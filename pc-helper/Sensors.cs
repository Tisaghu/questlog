// What Windows can tell us: the program in front, whether it's a game, and the last keyboard, mouse or controller input.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Forms;
using Microsoft.Win32;

namespace QuestlogPC
{
    public static class Games
    {
        // game folders, with the game's own folder right after them
        static readonly string[] Folders = { @"\steamapps\common\", @"\xboxgames\", @"\epic games\", @"\gog games\", @"\gog galaxy\games\", @"\riot games\", @"\ea games\", @"\ubisoft game launcher\games\" };
        // things in those folders that aren't games
        static readonly string[] NotGames = { "wallpaper_engine", "steamworks shared", "steamvr", "launcher", "blender", "aseprite", "krita", "soundpad", "obs studio", "lossless scaling", "vtube studio", "riot client", "directxredist" };

        static HashSet<string> known = new HashSet<string>();
        static DateTime knownAt;

        /// <summary>programs Windows itself has recognised as games (the list Game Bar uses)</summary>
        static HashSet<string> Known()
        {
            if ((DateTime.UtcNow - knownAt).TotalSeconds < 60) return known;
            knownAt = DateTime.UtcNow;
            HashSet<string> l = new HashSet<string>();
            try
            {
                using (RegistryKey k = Registry.CurrentUser.OpenSubKey(@"System\GameConfigStore\Children"))
                    if (k != null)
                        foreach (string n in k.GetSubKeyNames())
                            using (RegistryKey c = k.OpenSubKey(n))
                            {
                                string p = c == null ? null : c.GetValue("MatchedExeFullPath") as string;
                                if (!string.IsNullOrEmpty(p)) l.Add(p.ToLowerInvariant());
                            }
            }
            catch { }
            return known = l;
        }

        public static bool IsGame(string path)
        {
            return IsGame(path, Known());
        }

        public static bool IsGame(string path, HashSet<string> windowsList)
        {
            string p = path.ToLowerInvariant(), folder = GameFolder(p);
            if (folder != null) return Array.IndexOf(NotGames, folder) < 0;
            return windowsList.Contains(p) || (p.Contains("minecraft") && p.EndsWith(@"\javaw.exe"));
        }

        static string GameFolder(string path)
        {
            foreach (string f in Folders)
            {
                int i = path.IndexOf(f, StringComparison.OrdinalIgnoreCase);
                if (i < 0) continue;
                string rest = path.Substring(i + f.Length);
                int j = rest.IndexOf('\\');
                if (j > 0) return rest.Substring(0, j);
            }
            return null;
        }

        /// <summary>folders can be called "rocketleague"; Steam's own record of the install has the real name</summary>
        static string SteamName(string path)
        {
            int i = path.IndexOf(Folders[0], StringComparison.OrdinalIgnoreCase);
            if (i < 0) return null;
            try
            {
                string folder = GameFolder(path);
                foreach (string f in Directory.GetFiles(path.Substring(0, i) + @"\steamapps", "appmanifest_*.acf"))
                {
                    string t = File.ReadAllText(f, Encoding.UTF8);
                    Match dir = Regex.Match(t, "\"installdir\"\\s+\"([^\"]+)\""), name = Regex.Match(t, "\"name\"\\s+\"([^\"]+)\"");
                    if (name.Success && dir.Success && dir.Groups[1].Value.Equals(folder, StringComparison.OrdinalIgnoreCase)) return name.Groups[1].Value.Replace("®", "").Replace("™", "");
                }
            }
            catch { }
            return null;
        }

        static readonly Dictionary<string, string> names = new Dictionary<string, string>();
        public static string NameOf(string path)
        {
            string n;
            if (names.TryGetValue(path, out n)) return n;
            n = SteamName(path) ?? GameFolder(path);
            if (n == null && path.IndexOf("minecraft", StringComparison.OrdinalIgnoreCase) >= 0) n = "Minecraft";
            if (n == null)
            {
                try { n = FileVersionInfo.GetVersionInfo(path).FileDescription; }
                catch { }
            }
            if (string.IsNullOrWhiteSpace(n)) n = Path.GetFileNameWithoutExtension(path);
            return names[path] = n.Trim();
        }
    }

    public static class Win
    {
        [StructLayout(LayoutKind.Sequential)] struct LASTINPUTINFO { public uint cbSize; public uint dwTime; }
        [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LASTINPUTINFO i);
        [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
        [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, uint flags, StringBuilder s, ref uint size);
        [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
        [DllImport("powrprof.dll")] static extern uint CallNtPowerInformation(int level, IntPtr i, uint il, out uint o, uint ol);

        public static long InputAgoMs()
        {
            LASTINPUTINFO i = new LASTINPUTINFO();
            i.cbSize = (uint)Marshal.SizeOf(i);
            GetLastInputInfo(ref i);
            return unchecked((uint)Environment.TickCount - i.dwTime); // right across the 49-day wrap too
        }

        public static bool Running(uint pid)
        {
            try { using (Process p = Process.GetProcessById((int)pid)) return true; }
            catch (ArgumentException) { return false; }
        }

        /// <summary>full path of the program in front, or null</summary>
        public static string Foreground(out uint pid)
        {
            GetWindowThreadProcessId(GetForegroundWindow(), out pid);
            if (pid == 0) return null;
            IntPtr h = OpenProcess(0x1000, false, pid); // limited info: works for elevated programs as well
            if (h == IntPtr.Zero) return null;
            try
            {
                StringBuilder sb = new StringBuilder(1024);
                uint n = 1024;
                return QueryFullProcessImageName(h, 0, sb, ref n) ? sb.ToString() : null;
            }
            finally { CloseHandle(h); }
        }

        /// <summary>something is keeping the screen awake, which is what video players do while playing</summary>
        public static bool VideoPlaying()
        {
            uint state;
            return CallNtPowerInformation(16, IntPtr.Zero, 0, out state, 4) == 0 && (state & 2) != 0;
        }
    }

    /// <summary>Controllers don't count as input to Windows. Xbox-style ones are polled; others (PlayStation, ...) are listened to while a game is in front.</summary>
    public class Pads : NativeWindow
    {
        [StructLayout(LayoutKind.Sequential)] struct PadState { public uint Packet; public ushort Buttons; public byte LT, RT; public short LX, LY, RX, RY; }
        [DllImport("xinput1_4.dll")] static extern uint XInputGetState(uint i, out PadState s);
        [StructLayout(LayoutKind.Sequential)] struct RawDevice { public ushort Page, Usage; public uint Flags; public IntPtr Target; }
        [DllImport("user32.dll", SetLastError = true)] static extern bool RegisterRawInputDevices(RawDevice[] d, uint n, uint size);
        [DllImport("user32.dll")] static extern uint GetRawInputData(IntPtr h, uint cmd, byte[] data, ref uint size, uint header);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern uint GetRawInputDeviceInfo(IntPtr dev, uint cmd, StringBuilder s, ref uint size);

        public DateTime LastUsed = DateTime.MinValue;
        bool listening;
        readonly byte[] buf = new byte[4096];
        readonly Dictionary<IntPtr, byte[]> rest = new Dictionary<IntPtr, byte[]>();

        public Pads() { CreateHandle(new CreateParams()); }

        public void Poll(bool gameInFront)
        {
            if (gameInFront)
                for (uint i = 0; i < 4; i++)
                {
                    PadState s;
                    try { if (XInputGetState(i, out s) != 0) continue; }
                    catch (DllNotFoundException) { break; }
                    if (s.Buttons != 0 || s.LT > 30 || s.RT > 30 || Far(s.LX) || Far(s.LY) || Far(s.RX) || Far(s.RY)) LastUsed = DateTime.UtcNow;
                }
            if (gameInFront == listening) return;
            listening = gameInFront;
            RawDevice[] d = new RawDevice[2];
            for (int i = 0; i < 2; i++)
            {
                d[i].Page = 1;
                d[i].Usage = (ushort)(4 + i); // joystick, gamepad
                d[i].Flags = gameInFront ? 0x100u : 0x1u; // also in the background / stop
                d[i].Target = gameInFront ? Handle : IntPtr.Zero;
            }
            RegisterRawInputDevices(d, 2, (uint)Marshal.SizeOf(typeof(RawDevice)));
            rest.Clear();
        }

        static bool Far(short v) { return v > 9000 || v < -9000; }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == 0xFF)
            {
                try { Raw(m.LParam); }
                catch { }
            }
            base.WndProc(ref m);
        }

        void Raw(IntPtr h)
        {
            int head = 8 + 2 * IntPtr.Size;
            uint size = (uint)buf.Length;
            uint got = GetRawInputData(h, 0x10000003, buf, ref size, (uint)head);
            if (got == 0 || got == uint.MaxValue || BitConverter.ToUInt32(buf, 0) != 2) return;
            IntPtr dev = IntPtr.Size == 8 ? (IntPtr)BitConverter.ToInt64(buf, 8) : (IntPtr)BitConverter.ToInt32(buf, 8);
            byte[] was;
            if (!rest.TryGetValue(dev, out was))
            {
                uint n = 512;
                StringBuilder name = new StringBuilder(512);
                GetRawInputDeviceInfo(dev, 0x20000007, name, ref n);
                was = name.ToString().ToUpperInvariant().Contains("IG_") ? null : new byte[0]; // IG_ = Xbox-style, polled above
                rest[dev] = was;
            }
            if (was == null) return;
            int at = head + 8, len = Math.Min(8, (int)BitConverter.ToUInt32(buf, head));
            if (len < 2) return;
            byte[] now = new byte[len];
            Buffer.BlockCopy(buf, at, now, 0, len);
            if (was.Length == len && was[0] == now[0])
            {
                if (!Moved(was, now)) return;
                LastUsed = DateTime.UtcNow;
            }
            rest[dev] = now;
        }

        /// <summary>a stick or trigger moved, beyond the tiny wobble of a pad lying on the table. Being connected is not enough.</summary>
        public static bool Moved(byte[] was, byte[] now)
        {
            // sticks follow the report id; in the two PlayStation Bluetooth modes a running counter or flags come first
            int from = now[0] == 0x31 ? 2 : now[0] == 0x11 ? 3 : 1, to = Math.Min(now.Length, now[0] == 0x31 ? 8 : 7);
            for (int i = from; i < to; i++) if (Math.Abs(now[i] - was[i]) > 12) return true;
            return false;
        }
    }
}
