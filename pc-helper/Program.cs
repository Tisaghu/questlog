// Questlog PC: a tray program that notices games and computer use, and tells the Questlog phone app over Wi-Fi.
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Net;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Questlog PC")]
[assembly: AssemblyProduct("Questlog PC")]
[assembly: AssemblyVersion("1.0.0.0")]

namespace QuestlogPC
{
    class Config
    {
        public string Code;
        public bool Paused, First;
        /// <summary>your corrections: program path -> is it a game</summary>
        public readonly Dictionary<string, bool> Apps = new Dictionary<string, bool>(StringComparer.OrdinalIgnoreCase);
        readonly string path;

        public Config(string dir)
        {
            Directory.CreateDirectory(dir);
            path = Path.Combine(dir, "config.txt");
            if (File.Exists(path))
                foreach (string line in File.ReadAllLines(path, Encoding.UTF8))
                {
                    int i = line.IndexOf('=');
                    if (i < 0) continue;
                    string k = line.Substring(0, i), v = line.Substring(i + 1);
                    if (k == "code") Code = v;
                    else if (k == "paused") Paused = v == "1";
                    else if (k == "game") Apps[v] = true;
                    else if (k == "notgame") Apps[v] = false;
                }
            if (!string.IsNullOrEmpty(Code)) return;
            First = true;
            Code = Crypt.NewCode();
            Save();
        }

        public void Save()
        {
            List<string> l = new List<string> { "code=" + Code, "paused=" + (Paused ? "1" : "0") };
            foreach (KeyValuePair<string, bool> a in Apps) l.Add((a.Value ? "game=" : "notgame=") + a.Key);
            File.WriteAllLines(path, l.ToArray(), new UTF8Encoding(false));
        }
    }

    class Tray : ApplicationContext
    {
        const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
        static readonly DateTime Epoch = new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        const long VideoCap = 60 * Tracker.Min; // a video left running with nobody there stops counting after this

        readonly object gate = new object();
        readonly Config cfg;
        readonly Tracker tracker;
        readonly Pads pads = new Pads();
        readonly NotifyIcon icon = new NotifyIcon();
        readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer();
        readonly string self = Application.ExecutablePath;
        string lastApp;
        bool locked;
        long saved;
        string linkError;
        Form pair;

        static long Now() { return (long)(DateTime.UtcNow - Epoch).TotalMilliseconds; }

        public Tray(string dir, IPAddress bind, int port, bool test)
        {
            cfg = new Config(dir);
            tracker = new Tracker(dir);
            try { new Link(bind, port, delegate { return cfg.Code; }, Report).Start(); }
            catch (Exception e) { linkError = e.Message; }

            SystemEvents.SessionSwitch += delegate(object o, SessionSwitchEventArgs e)
            {
                if (e.Reason == SessionSwitchReason.SessionLock) { locked = true; lock (gate) tracker.Stop(); }
                else if (e.Reason == SessionSwitchReason.SessionUnlock) locked = false;
            };
            SystemEvents.SessionEnding += delegate { lock (gate) tracker.Stop(); };
            timer.Interval = 2000;
            timer.Tick += delegate { Sample(); };
            timer.Start();
            if (test) return;

            icon.Icon = MakeIcon();
            icon.Text = "Questlog PC";
            icon.ContextMenuStrip = new ContextMenuStrip();
            icon.ContextMenuStrip.Items.Add("…");
            icon.ContextMenuStrip.Opening += delegate { BuildMenu(icon.ContextMenuStrip.Items); };
            icon.DoubleClick += delegate { ShowPair(); };
            icon.Visible = true;
            if (cfg.First)
            {
                SetStartup(true);
                ShowPair();
            }
        }

        bool IsGame(string path)
        {
            bool mine;
            return cfg.Apps.TryGetValue(path, out mine) ? mine : Games.IsGame(path);
        }

        void Sample()
        {
            if (cfg.Paused || locked) { pads.Poll(false); return; }
            string path = Win.Foreground();
            bool game = path != null && IsGame(path);
            pads.Poll(game);
            if (path != null && !path.Equals(self, StringComparison.OrdinalIgnoreCase) && !path.EndsWith(@"\explorer.exe", StringComparison.OrdinalIgnoreCase)) lastApp = path;
            long now = Now(), ago = Win.InputAgoMs();
            if (game) ago = Math.Min(ago, (long)Math.Min(1e12, (DateTime.UtcNow - pads.LastUsed).TotalMilliseconds));
            // a game keeps the screen awake all by itself, so for games only real input counts
            if (!game && ago < VideoCap && Win.VideoPlaying()) ago = 0;
            lock (gate)
            {
                tracker.Tick(now, game ? "game" : "computer", game ? Games.NameOf(path) : "", now - ago);
                if (now - saved > Tracker.Min) { saved = now; tracker.SaveCurrent(); }
            }
        }

        string Report(long from)
        {
            lock (gate)
            {
                List<object> l = new List<object>();
                foreach (Span s in tracker.Done) if (s.End > from) l.Add(Json(s));
                Dictionary<string, object> d = new Dictionary<string, object>();
                d["pc"] = Environment.MachineName;
                d["paused"] = cfg.Paused;
                d["current"] = tracker.Current == null ? null : Json(tracker.Current);
                d["sessions"] = l;
                JavaScriptSerializer j = new JavaScriptSerializer();
                j.MaxJsonLength = int.MaxValue;
                return j.Serialize(d);
            }
        }

        static object Json(Span s)
        {
            Dictionary<string, object> d = new Dictionary<string, object>();
            d["kind"] = s.Kind;
            d["name"] = s.Name;
            d["start"] = s.Start;
            d["end"] = s.End;
            return d;
        }

        // ---------------- tray menu ----------------
        static string Dur(long ms)
        {
            long m = ms / Tracker.Min;
            return m >= 60 ? (m / 60) + "h " + (m % 60) + "m" : m + "m";
        }

        void BuildMenu(ToolStripItemCollection items)
        {
            items.Clear();
            string now;
            long day = (long)(DateTime.Today.ToUniversalTime() - Epoch).TotalMilliseconds, game = 0, pc = 0;
            lock (gate)
            {
                Span c = tracker.Current;
                now = cfg.Paused ? "Paused" : c == null ? "Nothing right now" : (c.Kind == "game" ? "Playing " + c.Name : "Using the computer") + ", " + Dur(c.End - c.Start);
                List<Span> all = new List<Span>(tracker.Done);
                if (c != null) all.Add(c);
                foreach (Span s in all)
                {
                    long t = Math.Max(0, s.End - Math.Max(s.Start, day));
                    if (s.Kind == "game") game += t; else pc += t;
                }
            }
            items.Add(Label(now));
            items.Add(Label("Today: games " + Dur(game) + ", computer " + Dur(pc)));
            if (linkError != null) items.Add(Label("Phone link is off: " + linkError));
            items.Add(new ToolStripSeparator());
            if (lastApp != null)
            {
                string app = lastApp;
                bool isGame = IsGame(app);
                items.Add(Toggle("“" + Games.NameOf(app) + "” is a game", isGame, delegate { cfg.Apps[app] = !isGame; cfg.Save(); }));
            }
            items.Add("Link a phone…", null, delegate { ShowPair(); });
            items.Add(Toggle("Pause tracking", cfg.Paused, delegate
            {
                cfg.Paused = !cfg.Paused;
                cfg.Save();
                if (cfg.Paused) lock (gate) tracker.Stop();
            }));
            items.Add(Toggle("Start with Windows", Startup(), delegate { SetStartup(!Startup()); }));
            items.Add(new ToolStripSeparator());
            items.Add("Quit", null, delegate { Quit(); });
        }

        static ToolStripItem Label(string s) { return new ToolStripMenuItem(s.Replace("&", "&&")) { Enabled = false }; }
        static ToolStripItem Toggle(string s, bool on, EventHandler click) { return new ToolStripMenuItem(s.Replace("&", "&&"), null, click) { Checked = on }; }

        void Quit()
        {
            lock (gate) tracker.Stop();
            icon.Visible = false;
            ExitThread();
        }

        static bool Startup()
        {
            using (RegistryKey k = Registry.CurrentUser.OpenSubKey(RunKey)) return k != null && k.GetValue("QuestlogPC") != null;
        }

        void SetStartup(bool on)
        {
            using (RegistryKey k = Registry.CurrentUser.CreateSubKey(RunKey))
                if (on) k.SetValue("QuestlogPC", "\"" + self + "\"");
                else k.DeleteValue("QuestlogPC", false);
        }

        void ShowPair()
        {
            if (pair != null && !pair.IsDisposed) { pair.Activate(); return; }
            string c = cfg.Code;
            pair = new Form { Text = "Link Questlog on your phone", ClientSize = new Size(430, 250), FormBorderStyle = FormBorderStyle.FixedDialog, MaximizeBox = false, MinimizeBox = false, StartPosition = FormStartPosition.CenterScreen, BackColor = Color.FromArgb(24, 20, 40), ForeColor = Color.White, Font = new Font("Segoe UI", 10f), Icon = icon.Icon };
            pair.Controls.Add(new Label { Text = "In Questlog on your phone, open Settings, tap “Link my PC” and type this code:", Location = new Point(20, 18), Size = new Size(390, 44) });
            pair.Controls.Add(new Label { Text = c.Substring(0, 4) + " " + c.Substring(4, 4) + " " + c.Substring(8, 4), Font = new Font("Consolas", 24f, FontStyle.Bold), ForeColor = Color.FromArgb(196, 170, 255), Location = new Point(14, 68), Size = new Size(400, 50), TextAlign = ContentAlignment.MiddleCenter });
            pair.Controls.Add(new Label { Text = "Phone and PC need to be on the same Wi-Fi. If Windows asks about network access, choose Allow.\n\nQuestlog PC runs next to the clock and starts with Windows. Right-click its icon to change that.", Location = new Point(20, 130), Size = new Size(390, 110), ForeColor = Color.FromArgb(180, 175, 200) });
            pair.Show();
        }

        static Icon MakeIcon()
        {
            using (Bitmap b = new Bitmap(32, 32))
            using (Graphics g = Graphics.FromImage(b))
            using (SolidBrush bg = new SolidBrush(Color.FromArgb(139, 92, 246)))
            using (Font f = new Font("Segoe UI", 17f, FontStyle.Bold, GraphicsUnit.Pixel))
            using (StringFormat mid = new StringFormat { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center })
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.FillEllipse(bg, 0, 0, 31, 31);
                g.DrawString("Q", f, Brushes.White, new RectangleF(0, 0, 32, 32), mid);
                return Icon.FromHandle(b.GetHicon());
            }
        }
    }

    static class Program
    {
        /// <summary>--test DIR PORT runs without a tray icon, only reachable from this PC</summary>
        [STAThread]
        static void Main(string[] a)
        {
            Application.EnableVisualStyles();
            if (a.Length == 3 && a[0] == "--test")
            {
                Application.Run(new Tray(a[1], IPAddress.Loopback, int.Parse(a[2]), true));
                return;
            }
            bool fresh;
            using (Mutex one = new Mutex(true, "QuestlogPC", out fresh))
            {
                if (!fresh) return;
                string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "QuestlogPC");
                Application.Run(new Tray(dir, IPAddress.Any, Link.Port, false));
            }
        }
    }
}
