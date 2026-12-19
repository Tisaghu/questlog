// Turns "what is in front, and when was the last input" into sessions. No Windows calls here, so it can be tested.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;

namespace QuestlogPC
{
    public class Span
    {
        public string Kind; // "game" or "computer"
        public string Name; // the game's name; empty for computer time (which programs you use is never stored)
        public long Start, End;
    }

    public class Tracker
    {
        public const long Sec = 1000, Min = 60 * Sec;
        const long ComputerIdle = 5 * Min, GameIdle = 10 * Min; // longer for games: cutscenes, loading, waiting for a turn
        const long SwitchAfter = 2 * Min; // a quick alt-tab doesn't split a session
        const long EnterGame = 30 * Sec; // going into a game from the desktop counts sooner, or alt-tabbing back and forth would keep it from ever counting
        const long MergeGap = 3 * Min, Shortest = 1 * Min, Asleep = 90 * Sec, Fresh = 15 * Sec;
        const long Keep = 30L * 24 * 60 * Min;

        public readonly List<Span> Done = new List<Span>();
        /// <summary>the open session; End is the last moment it was seen in use</summary>
        public Span Current;
        Span pending;
        /// <summary>what to show as happening now: a game at once, though it only becomes a session of its own after EnterGame</summary>
        public Span Showing { get { return pending != null && pending.Kind == "game" ? pending : Current; } }
        long lastTick;
        /// <summary>set when the current game was closed, so leaving it counts at once instead of after SwitchAfter</summary>
        public bool GameClosed;
        readonly string dir;

        public Tracker(string dataDir)
        {
            dir = dataDir;
            if (dir == null) return;
            Directory.CreateDirectory(dir);
            Done.AddRange(Read("sessions.tsv"));
            // left open by a crash or power cut: it ended when it was last seen
            foreach (Span s in Read("current.tsv")) { Current = s; Close(s.End); }
        }

        /// <param name="lastActive">last input (or now, while a video is playing)</param>
        public void Tick(long now, string kind, string name, long lastActive)
        {
            if (lastTick > 0 && (now - lastTick > Asleep || now < lastTick)) Stop(); // the PC slept, or the clock was set back
            lastTick = now;
            if (lastActive > now) lastActive = now;
            bool active = now - lastActive <= Fresh;

            if (Current == null)
            {
                if (active) Current = New(kind, name, now, now);
                return;
            }
            if (Current.Kind == kind && Current.Name == name)
            {
                pending = null;
                if (lastActive > Current.End) Current.End = lastActive;
            }
            else if (active)
            {
                if (pending == null || pending.Kind != kind || pending.Name != name) pending = New(kind, name, now, now);
                pending.End = now;
                if (now - pending.Start >= (GameClosed && Current.Kind == "game" ? 0 : kind == "game" && Current.Kind != "game" ? EnterGame : SwitchAfter))
                {
                    Span next = pending;
                    Close(next.Start);
                    Current = next;
                }
                return;
            }
            if (now - Current.End > (Current.Kind == "game" ? GameIdle : ComputerIdle)) Stop();
        }

        /// <summary>end the open session at the last moment it was in use (screen locked, paused, quitting)</summary>
        public void Stop()
        {
            if (Current != null) Close(Current.End);
        }

        void Close(long end)
        {
            Span s = Current;
            Current = null;
            pending = null;
            GameClosed = false;
            s.End = end;
            Span last = Done.Count > 0 ? Done[Done.Count - 1] : null;
            if (last != null && last.Kind == s.Kind && last.Name == s.Name && s.Start - last.End <= MergeGap && s.End > last.End) last.End = s.End;
            else if (s.End - s.Start >= Shortest) Done.Add(s);
            Done.RemoveAll(delegate(Span x) { return x.End < end - Keep; });
            if (dir == null) return;
            Write("sessions.tsv", Done);
            SaveCurrent();
        }

        public void SaveCurrent()
        {
            if (dir == null) return;
            List<Span> l = new List<Span>();
            if (Current != null) l.Add(Current);
            Write("current.tsv", l);
        }

        static Span New(string kind, string name, long start, long end)
        {
            return new Span { Kind = kind, Name = name, Start = start, End = end };
        }

        List<Span> Read(string file)
        {
            List<Span> l = new List<Span>();
            string path = Path.Combine(dir, file);
            if (!File.Exists(path)) return l;
            foreach (string line in File.ReadAllLines(path, Encoding.UTF8))
            {
                string[] p = line.Split('\t');
                long a, b;
                if (p.Length == 4 && long.TryParse(p[0], out a) && long.TryParse(p[1], out b) && b >= a) l.Add(New(p[2], p[3], a, b));
            }
            return l;
        }

        void Write(string file, List<Span> l)
        {
            StringBuilder sb = new StringBuilder();
            foreach (Span s in l)
                sb.Append(s.Start.ToString(CultureInfo.InvariantCulture)).Append('\t').Append(s.End.ToString(CultureInfo.InvariantCulture)).Append('\t').Append(s.Kind).Append('\t').Append(s.Name.Replace('\t', ' ')).Append('\n');
            string path = Path.Combine(dir, file), tmp = path + ".tmp";
            File.WriteAllText(tmp, sb.ToString(), new UTF8Encoding(false));
            if (File.Exists(path)) File.Replace(tmp, path, null);
            else File.Move(tmp, path);
        }
    }
}
