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
        public static string Decrypt(string code, string hex)
        {
            if (hex.Length < 64 || hex.Length % 32 != 0) throw new IOException("bad reply");
            byte[] all = new byte[hex.Length / 2];
            for (int i = 0; i < all.Length; i++) all[i] = Convert.ToByte(hex.Substring(2 * i, 2), 16);
            using (Aes aes = Aes.Create())
            {
                aes.Key = Key("aes", code);
                byte[] iv = new byte[16];
                Buffer.BlockCopy(all, 0, iv, 0, 16);
                aes.IV = iv;
                using (ICryptoTransform d = aes.CreateDecryptor())
                    return Encoding.UTF8.GetString(d.TransformFinalBlock(all, 16, all.Length - 16));
            }
        }
    }

    public class Link
    {
        public const int Port = 48653;
        /// <summary>where the phone listens while it's on home Wi-Fi (PcWatchService.java)</summary>
        public const int PhonePort = 48654;
        readonly Func<string> code;
        readonly Func<long, string> report;
        /// <summary>a phone with the right code came by from this address</summary>
        public Action<IPAddress> PhoneSeen;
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
                IPEndPoint at = c.Client.RemoteEndPoint as IPEndPoint;
                if (at != null && PhoneSeen != null) PhoneSeen(at.Address.IsIPv4MappedToIPv6 ? at.Address.MapToIPv4() : at.Address);
            }
        }

        /// <summary>
        /// The other way round: ask the phone something ("status", "break:15") and get its JSON answer.
        /// The phone sends a random value; we send ours, the command and a mac over both; it answers encrypted, with a mac over both too.
        /// </summary>
        public static string Ask(IPAddress phone, int port, string code, string cmd)
        {
            using (TcpClient c = new TcpClient())
            {
                IAsyncResult r = c.BeginConnect(phone, port, null, null);
                if (!r.AsyncWaitHandle.WaitOne(4000)) throw new IOException("phone not reachable");
                c.EndConnect(r);
                c.ReceiveTimeout = c.SendTimeout = 6000;
                using (NetworkStream s = c.GetStream())
                {
                    string theirs = ReadLine(s), mine = Crypt.Hex(Crypt.Random(16));
                    Send(s, mine + " " + cmd + " " + Crypt.Mac(code, "cmd " + theirs + " " + mine + " " + cmd));
                    string[] p = ReadLine(s, 1 << 16).Split(' ');
                    if (p.Length != 2 || !Crypt.Same(p[1], Crypt.Mac(code, "reply " + theirs + " " + mine + " " + p[0]))) throw new IOException("the phone didn't accept the code");
                    return Crypt.Decrypt(code, p[0]);
                }
            }
        }

        static void Send(NetworkStream s, string line)
        {
            byte[] b = Encoding.ASCII.GetBytes(line + "\n");
            s.Write(b, 0, b.Length);
        }

        static string ReadLine(NetworkStream s, int max = 300)
        {
            StringBuilder sb = new StringBuilder();
            while (sb.Length < max)
            {
                int b = s.ReadByte();
                if (b < 0 || b == '\n') return sb.ToString();
                sb.Append((char)b);
            }
            throw new IOException("line too long");
        }
    }
}
