// The Wi-Fi side: answers "is there a Questlog PC here?" and gives sessions to a phone that knows the pairing code.
// Not HTTP on purpose, so a web page can't talk to it. The code itself is never sent, and replies are encrypted.
using System;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Threading;

namespace QuestlogPC
{
    public static class Crypt
    {
        const string Letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 letters, no I, O, 0 or 1

        public static byte[] Random(int n)
        {
            byte[] b = new byte[n];
            using (RandomNumberGenerator r = RandomNumberGenerator.Create()) r.GetBytes(b);
            return b;
        }
        /// <summary>12 letters = 60 bits</summary>
        public static string NewCode()
        {
            StringBuilder sb = new StringBuilder();
            foreach (byte b in Random(12)) sb.Append(Letters[b % 32]);
            return sb.ToString();
        }
        public static byte[] Key(string use, string code)
        {
            using (SHA256 h = SHA256.Create()) return h.ComputeHash(Encoding.UTF8.GetBytes("questlog-pc:" + use + ":" + code));
        }
        public static string Mac(string code, string msg)
        {
            using (HMACSHA256 h = new HMACSHA256(Key("mac", code))) return Hex(h.ComputeHash(Encoding.UTF8.GetBytes(msg)));
        }
        public static string Hex(byte[] b)
        {
            return BitConverter.ToString(b).Replace("-", "").ToLowerInvariant();
        }
        public static bool Same(string a, string b)
        {
            if (a.Length != b.Length) return false;
            int d = 0;
            for (int i = 0; i < a.Length; i++) d |= a[i] ^ b[i];
            return d == 0;
        }
        public static string Encrypt(string code, string text)
        {
            using (Aes aes = Aes.Create())
            {
                aes.Key = Key("aes", code);
                aes.IV = Random(16); // CBC + PKCS7 are the defaults
                byte[] t = Encoding.UTF8.GetBytes(text);
                using (ICryptoTransform e = aes.CreateEncryptor())
                {
                    byte[] c = e.TransformFinalBlock(t, 0, t.Length);
                    byte[] all = new byte[16 + c.Length];
                    Buffer.BlockCopy(aes.IV, 0, all, 0, 16);
                    Buffer.BlockCopy(c, 0, all, 16, c.Length);
                    return Hex(all);
                }
            }
        }
    }

    public class Link
    {
        public const int Port = 48653;
        readonly Func<string> code;
        readonly Func<long, string> report;
        readonly IPAddress bind;
        readonly int port;
        readonly SemaphoreSlim slots = new SemaphoreSlim(8);

        public Link(IPAddress bind, int port, Func<string> code, Func<long, string> report)
        {
            this.bind = bind;
            this.port = port;
            this.code = code;
            this.report = report;
        }

        public void Start()
        {
            TcpListener tcp = new TcpListener(bind, port);
            tcp.Start();
            UdpClient udp = new UdpClient(new IPEndPoint(bind, port));
            Run(delegate
            {
                TcpClient c = tcp.AcceptTcpClient();
                if (!slots.Wait(0)) { c.Close(); return; }
                ThreadPool.QueueUserWorkItem(delegate
                {
                    try { Serve(c); }
                    catch { }
                    finally { c.Close(); slots.Release(); }
                });
            });
            Run(delegate
            {
                IPEndPoint from = new IPEndPoint(IPAddress.Any, 0);
                byte[] b = udp.Receive(ref from);
                if (Encoding.ASCII.GetString(b) != "QUESTLOG-PC?") return;
                byte[] r = Encoding.ASCII.GetBytes("QUESTLOG-PC!");
                udp.Send(r, r.Length, from);
            });
        }

        static void Run(Action step)
        {
            Thread t = new Thread(delegate()
            {
                for (;;)
                {
                    try { step(); }
                    catch { Thread.Sleep(250); } // e.g. a UDP "port unreachable" from a phone that left
                }
            });
            t.IsBackground = true;
            t.Start();
        }

        void Serve(TcpClient c)
        {
            c.ReceiveTimeout = c.SendTimeout = 5000;
            using (NetworkStream s = c.GetStream())
            {
                string mine = Crypt.Hex(Crypt.Random(16)), key = code();
                Send(s, mine);
                // "<phone's random> <from, ms> <mac>"
                string[] p = ReadLine(s).Split(' ');
                long from;
                if (p.Length != 3 || !long.TryParse(p[1], out from) || !Crypt.Same(p[2], Crypt.Mac(key, "phone " + mine + " " + p[0] + " " + p[1])))
                {
                    Send(s, "NO");
                    return;
                }
                string body = Crypt.Encrypt(key, report(from));
                Send(s, body + " " + Crypt.Mac(key, "pc " + mine + " " + p[0] + " " + body));
            }
        }

        static void Send(NetworkStream s, string line)
        {
            byte[] b = Encoding.ASCII.GetBytes(line + "\n");
            s.Write(b, 0, b.Length);
        }

        static string ReadLine(NetworkStream s)
        {
            StringBuilder sb = new StringBuilder();
            while (sb.Length < 300)
            {
                int b = s.ReadByte();
                if (b < 0 || b == '\n') return sb.ToString();
                sb.Append((char)b);
            }
            throw new IOException("line too long");
        }
    }
}
