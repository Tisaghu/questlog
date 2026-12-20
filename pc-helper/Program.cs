// Questlog PC: a tray program that notices games and computer use, and tells the Questlog phone app over Wi-Fi.
using System;
using System.Collections.Generic;
using System.Drawing;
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
        public string Code, Phone = "";
        public bool Paused, First, Shown, Quiet, Remind = true;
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
                    else if (k == "shown") Shown = v == "1";
                    else if (k == "quiet") Quiet = v == "1";
                    else if (k == "remind") Remind = v == "1";
                    else if (k == "phone") Phone = v;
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
            List<string> l = new List<string> { "code=" + Code, "paused=" + (Paused ? "1" : "0"), "shown=" + (Shown ? "1" : "0"), "quiet=" + (Quiet ? "1" : "0"), "remind=" + (Remind ? "1" : "0"), "phone=" + Phone };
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
        /// <summary>a phone with the right code just asked for sessions (set on a network thread)</summary>
        volatile bool phoneCame;
        readonly Icon idle = Sword.Icon(Color.FromArgb(95, 95, 110), Color.FromArgb(60, 60, 72)),
            using_ = Sword.Icon(Color.FromArgb(139, 70, 250), Color.FromArgb(100, 35, 205)),
            playing = Sword.Icon(Color.FromArgb(34, 197, 94), Color.FromArgb(18, 130, 60));
        uint gamePid;
        /// <summary>runs replies from the phone on this thread</summary>
        readonly Control ui = new Control();
        /// <summary>where a phone with the right code last came from (set on a network thread)</summary>
        volatile string phoneSeen;
        readonly Reminders rem = new Reminders();
        bool asking;
        /// <summary>what the phone said last: its usual break length, and when its break timer rings (0 = none)</summary>
        int usual = 15;
        long breakEnds;
        static readonly Color Amber = Color.FromArgb(245, 158, 11);

        static long Now() { return (long)(DateTime.UtcNow - Epoch).TotalMilliseconds; }

        public Tray(string dir, IPAddress bind, int port, bool test)
        {
            cfg = new Config(dir);
            tracker = new Tracker(dir);
            IntPtr made = ui.Handle; // so BeginInvoke works
            try { new Link(bind, port, delegate { return cfg.Code; }, Report) { PhoneSeen = delegate(IPAddress a) { phoneSeen = a.ToString(); } }.Start(); }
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

            icon.Icon = idle;
            icon.Text = "Questlog PC";
            icon.ContextMenuStrip = new ContextMenuStrip();
            icon.ContextMenuStrip.Items.Add("…");
            icon.ContextMenuStrip.Opening += delegate { BuildMenu(icon.ContextMenuStrip.Items); };
            icon.DoubleClick += delegate { ShowPair(); };
            icon.Visible = true;
            timer.Tick += delegate { ShowStatus(); RemindTick(); };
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
            uint pid;
            string path = Win.Foreground(out pid);
            bool game = path != null && IsGame(path);
            pads.Poll(game);
            if (game) gamePid = pid;
            bool closed = !game && gamePid != 0 && !Win.Running(gamePid);
            if (closed) gamePid = 0;
            if (path != null && !path.Equals(self, StringComparison.OrdinalIgnoreCase) && !path.EndsWith(@"\explorer.exe", StringComparison.OrdinalIgnoreCase)) lastApp = path;
            long now = Now(), ago = Win.InputAgoMs();
            if (game) ago = Math.Min(ago, (long)Math.Min(1e12, (DateTime.UtcNow - pads.LastUsed).TotalMilliseconds));
            // a game keeps the screen awake all by itself, so for games only real input counts
            if (!game && ago < VideoCap && Win.VideoPlaying()) ago = 0;
            lock (gate)
            {
                if (game) tracker.GameClosed = false;
                else if (closed) tracker.GameClosed = true;
                tracker.Tick(now, game ? "game" : "computer", game ? Games.NameOf(path) : "", now - ago);
                if (now - saved > Tracker.Min) { saved = now; tracker.SaveCurrent(); }
            }
        }

        string Report(long from)
        {
            phoneCame = true;
            lock (gate)
            {
                List<object> l = new List<object>();
                foreach (Span s in tracker.Done) if (s.End > from) l.Add(Json(s));
                Dictionary<string, object> d = new Dictionary<string, object>();
                d["pc"] = Environment.MachineName;
                d["paused"] = cfg.Paused;
                d["current"] = tracker.Showing == null ? null : Json(tracker.Showing);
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

        // ---------------- break timer reminders ----------------
        static string At(long ms) { return Epoch.AddMilliseconds(ms).ToLocalTime().ToShortTimeString(); }

        void RemindTick()
        {
            string seen = phoneSeen;
            if (seen != null && seen != cfg.Phone) { cfg.Phone = seen; cfg.Save(); }
            if (!cfg.Remind || cfg.Paused || asking) return;
            // what the start/stop pop-ups settled on, so a window that only flashes by doesn't count
            string key = said, game = key.StartsWith("game:") ? key.Substring(5) : null;
            long now = Now();
            if (!rem.Due(now, key != "", game)) return;
            string started = rem.StartedGame;
            asking = true;
            AskPhone("status", delegate(Dictionary<string, object> r)
            {
                asking = false;
                long t = Now();
                if (r != null && breakEnds > t) { rem.BreakRunning(t, breakEnds); return; }
                rem.Shown(t);
                // the phone couldn't be asked: remind anyway, the buttons say so if it still can't be reached
                string what = started != null ? "Starting " + started : (game != null ? "Playing " + game : "On the computer") + " for " + Dur(t - rem.ActiveSince);
                int alt = usual == 30 ? 60 : 30;
                using (Icon big = (Icon)(game != null ? playing : using_).Clone())
                    Popup.Ask(big.ToBitmap(), Amber, "⏱ No break timer running", what + ". Set one on your phone?", new[] { usual + " min", alt + " min", "Not now" }, delegate(int i)
                    {
                        if (i == 0) StartBreak(usual);
                        else if (i == 1) StartBreak(alt);
                    });
            });
        }

        void StartBreak(int min)
        {
            AskPhone("break:" + min, delegate(Dictionary<string, object> r)
            {
                using (Icon big = (Icon)using_.Clone())
                {
                    if (r == null) { Popup.Say(big.ToBitmap(), Color.Gray, "Couldn’t reach your phone", "Open Questlog on it, then try again"); return; }
                    rem.BreakRunning(Now(), breakEnds);
                    Popup.Say(big.ToBitmap(), Amber, "⏱ Break timer set on your phone", min + " min, rings at " + At(breakEnds));
                }
            });
        }

        /// <summary>asks the phone on another thread; done gets its answer on this one, or null if it couldn't be reached</summary>
        void AskPhone(string cmd, Action<Dictionary<string, object>> done)
        {
            string ip = cfg.Phone, code = cfg.Code;
            ThreadPool.QueueUserWorkItem(delegate
            {
                Dictionary<string, object> r = null;
                // a sleeping phone can take a moment to answer, so try twice
                for (int i = 0; i < 2 && r == null && !string.IsNullOrEmpty(ip); i++)
                    try { r = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(Link.Ask(IPAddress.Parse(ip), Link.PhonePort, code, cmd)); }
                    catch { Thread.Sleep(500); }
                ui.BeginInvoke((Action)delegate
                {
                    if (r != null)
                    {
                        object u, e;
                        if (r.TryGetValue("usual", out u)) usual = Math.Max(1, Convert.ToInt32(u));
                        if (r.TryGetValue("ends", out e)) breakEnds = Convert.ToInt64(e);
                    }
                    done(r);
                });
            });
        }

        // ---------------- tray menu ----------------
        static string Dur(long ms)
        {
            long m = ms / Tracker.Min;
            return m >= 60 ? (m / 60) + "h " + (m % 60) + "m" : m + "m";
        }

        string NowText()
        {
            Span c = tracker.Showing;
            return cfg.Paused ? "Paused" : c == null ? "Not counting (PC not in use)" : (c.Kind == "game" ? "Playing " + c.Name : "Using the computer") + ", " + Dur(c.End - c.Start);
        }

        /// <summary>keeps the icon by the clock up to date: grey = not counting, purple = computer, green = game</summary>
        void ShowStatus()
        {
            string text;
            Icon want;
            lock (gate)
            {
                text = "Questlog PC: " + NowText();
                want = cfg.Paused || tracker.Showing == null ? idle : tracker.Showing.Kind == "game" ? playing : using_;
            }
            if (text.Length > 63) text = text.Substring(0, 62) + "…"; // Windows' limit
            if (icon.Text != text) icon.Text = text;
            if (icon.Icon != want) icon.Icon = want;
            if (!cfg.Shown) PutByClock();
            Announce();
            if (phoneCame)
            {
                phoneCame = false;
                if (pair == null || pair.IsDisposed) return;
                pair.Close();
                icon.ShowBalloonTip(8000, "Linked to your phone", "Questlog PC keeps running here, next to the clock. Point at the sword to see what it’s counting.", ToolTipIcon.None);
            }
        }

        // what the last pop-up was about, and what it may change to once that has held for a few seconds
        string said = "", next = "";
        DateTime nextAt;
        Span was;
        string ended = "";

        /// <summary>a small message when it starts, switches or stops</summary>
        void Announce()
        {
            Span c;
            lock (gate) c = cfg.Paused ? null : tracker.Showing;
            string key = c == null ? "" : c.Kind + ":" + c.Name;
            if (key == said) { next = key; if (c != null) was = c; return; }
            if (key != next) { next = key; nextAt = DateTime.UtcNow; return; }
            if ((DateTime.UtcNow - nextAt).TotalSeconds < 3) return; // not for windows that just flash by
            said = key;
            if (was != null) ended = was.End - was.Start < Tracker.Min ? "" : (was.Kind == "game" ? was.Name : "Computer time") + " ended, " + Dur(was.End - was.Start);
            was = c;
            if (cfg.Quiet || Popup.Asking) return;
            bool game = c != null && c.Kind == "game";
            Color edge = c == null ? Color.Gray : game ? Color.FromArgb(34, 197, 94) : Color.FromArgb(139, 70, 250);
            using (Icon big = c == null ? (Icon)idle.Clone() : game ? (Icon)playing.Clone() : (Icon)using_.Clone())
                Popup.Say(big.ToBitmap(), edge, c == null ? "Stopped counting" : game ? "Counting: " + c.Name : "Counting computer time", ended);
            if (c != null) ended = ""; // after a stop nobody may have been there to read it, so repeat it with the next start
        }

        /// <summary>Windows 11 hides new icons behind the ^ arrow. Bring ours out, once; after that it's up to you.</summary>
        void PutByClock()
        {
            try
            {
                using (RegistryKey all = Registry.CurrentUser.OpenSubKey(@"Control Panel\NotifyIconSettings"))
                {
                    if (all == null) { cfg.Shown = true; cfg.Save(); return; } // older Windows
                    foreach (string n in all.GetSubKeyNames())
                        using (RegistryKey k = all.OpenSubKey(n, true))
                        {
                            if (k == null || !self.Equals(k.GetValue("ExecutablePath") as string, StringComparison.OrdinalIgnoreCase)) continue;
                            k.SetValue("IsPromoted", 1, RegistryValueKind.DWord);
                            cfg.Shown = true;
                        }
                }
                if (!cfg.Shown) return; // Windows hasn't listed the icon yet; try again in a moment
                cfg.Save();
                icon.Visible = false; // added again so Windows notices
                icon.Visible = true;
            }
            catch { cfg.Shown = true; }
        }

        void BuildMenu(ToolStripItemCollection items)
        {
            items.Clear();
            string now;
            long day = (long)(DateTime.Today.ToUniversalTime() - Epoch).TotalMilliseconds, game = 0, pc = 0;
            lock (gate)
            {
                Span c = tracker.Current;
                now = NowText();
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
            ToolStripMenuItem brk = new ToolStripMenuItem(breakEnds > Now() ? "Break timer on your phone rings at " + At(breakEnds) : "Start a break timer on your phone");
            List<int> mins = new List<int> { usual };
            foreach (int m in new[] { 15, 30, 45, 60 }) if (!mins.Contains(m)) mins.Add(m);
            foreach (int m in mins)
            {
                int n = m;
                brk.DropDownItems.Add(n + " min" + (n == usual ? " (usual)" : ""), null, delegate { StartBreak(n); });
            }
            items.Add(brk);
            items.Add(Toggle("Remind me to set a break timer", cfg.Remind, delegate { cfg.Remind = !cfg.Remind; cfg.Save(); }));
            items.Add(new ToolStripSeparator());
            items.Add("Link a phone…", null, delegate { ShowPair(); });
            items.Add(Toggle("Pause tracking", cfg.Paused, delegate
            {
                cfg.Paused = !cfg.Paused;
                cfg.Save();
                if (cfg.Paused) lock (gate) tracker.Stop();
            }));
            items.Add(Toggle("Pop-ups when it starts or stops", !cfg.Quiet, delegate { cfg.Quiet = !cfg.Quiet; cfg.Save(); }));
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
            phoneCame = false;
            pair = new Form { Text = "Link Questlog on your phone", ClientSize = new Size(430, 250), FormBorderStyle = FormBorderStyle.FixedDialog, MaximizeBox = false, MinimizeBox = false, StartPosition = FormStartPosition.CenterScreen, BackColor = Color.FromArgb(24, 20, 40), ForeColor = Color.White, Font = new Font("Segoe UI", 10f), Icon = icon.Icon };
            pair.Controls.Add(new Label { Text = "In Questlog on your phone, open Settings, tap “Link my PC” and type this code:", Location = new Point(20, 18), Size = new Size(390, 44) });
            pair.Controls.Add(new Label { Text = c.Substring(0, 4) + " " + c.Substring(4, 4) + " " + c.Substring(8, 4), Font = new Font("Consolas", 24f, FontStyle.Bold), ForeColor = Color.FromArgb(196, 170, 255), Location = new Point(14, 68), Size = new Size(400, 50), TextAlign = ContentAlignment.MiddleCenter });
            pair.Controls.Add(new Label { Text = "Phone and PC need to be on the same Wi-Fi. If Windows asks about network access, choose Allow.\n\nThis window closes once your phone is linked. Questlog PC keeps running as a sword next to the clock, and starts with Windows.", Location = new Point(20, 130), Size = new Size(390, 110), ForeColor = Color.FromArgb(180, 175, 200) });
            pair.Show();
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
