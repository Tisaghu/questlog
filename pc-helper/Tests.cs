// Run by build.ps1 before the real program is built.
using System;
using System.Collections.Generic;
using System.IO;
using QuestlogPC;

static class Tests
{
    const long S = Tracker.Sec, M = Tracker.Min, T0 = 1000000000000;
    static int bad;

    /// <summary>feeds a 2-second sample for `mins`; idle = nobody touched anything since it began</summary>
    static long Feed(Tracker t, long at, double mins, string kind, string name, bool idle)
    {
        long end = at + (long)(mins * M), from = at;
        for (; at < end; at += 2 * S) t.Tick(at, kind, name, idle ? from : at);
        return at;
    }
    static string Show(Tracker t)
    {
        List<string> l = new List<string>();
        foreach (Span s in t.Done) l.Add(s.Kind[0] + ":" + s.Name + ":" + Math.Round((s.Start - T0) / (double)M) + "-" + Math.Round((s.End - T0) / (double)M));
        return string.Join(" ", l.ToArray());
    }
    static void Is(string what, object got, object want)
    {
        bool ok = Equals(got, want);
        if (!ok) bad++;
        Console.WriteLine((ok ? "ok   " : "FAIL ") + what + (ok ? "" : "\n     got  " + got + "\n     want " + want));
    }

    static int Main()
    {
        Tracker t = new Tracker(null);
        long at = Feed(t, T0, 30, "game", "Stellaris", false);
        at = Feed(t, at, 1, "computer", "", false);
        at = Feed(t, at, 29, "game", "Stellaris", false);
        t.Stop();
        Is("a quick alt-tab doesn't split a game", Show(t), "g:Stellaris:0-60");

        t = new Tracker(null);
        at = Feed(t, T0, 30, "computer", "", false);
        at = Feed(t, at, 30, "game", "REPO", false);
        at = Feed(t, at, 30, "game", "PEAK", false);
        t.Stop();
        Is("switching is split at the moment it happened", Show(t), "c::0-30 g:REPO:30-60 g:PEAK:60-90");

        t = new Tracker(null);
        at = Feed(t, T0, 10, "computer", "", false);
        at = Feed(t, at, 0.1, "game", "REPO", false);
        Is("a game shows right away", t.Showing.Name, "REPO");
        at = Feed(t, at, 10, "game", "REPO", false);
        at = Feed(t, at, 0.5, "computer", "", false);
        Is("a quick alt-tab still shows the game", t.Showing.Name, "REPO");

        t = new Tracker(null);
        at = Feed(t, T0, 10, "computer", "", false);
        for (int i = 0; i < 5; i++)
        {
            at = Feed(t, at, 1, "game", "REPO", false);
            at = Feed(t, at, 1, "computer", "", false);
        }
        at = Feed(t, at, 10, "game", "REPO", false);
        t.Stop();
        Is("going back and forth at the start still counts as the game", Show(t), "c::0-10 g:REPO:10-30");

        t = new Tracker(null);
        at = Feed(t, T0, 20, "computer", "", false);
        at = Feed(t, at, 40, "computer", "", true);
        at = Feed(t, at, 10, "computer", "", false);
        t.Stop();
        Is("walking away ends it at the last input", Show(t), "c::0-20 c::60-70");

        t = new Tracker(null);
        at = Feed(t, T0, 20, "computer", "", false);
        at = Feed(t, at, 4, "computer", "", true);
        at = Feed(t, at, 10, "computer", "", false);
        t.Stop();
        Is("a short pause to read is kept", Show(t), "c::0-34");

        t = new Tracker(null);
        at = Feed(t, T0, 20, "game", "REPO", false);
        at = Feed(t, at, 8, "game", "REPO", true);
        at = Feed(t, at, 5, "game", "REPO", false);
        at = Feed(t, at, 60, "game", "REPO", true);
        t.Stop();
        Is("games allow a cutscene, not an hour left open", Show(t), "g:REPO:0-33");

        t = new Tracker(null);
        at = Feed(t, T0, 20, "computer", "", false);
        at = Feed(t, at + 480 * M, 10, "computer", "", false);
        t.Stop();
        Is("a night asleep isn't counted", Show(t), "c::0-20 c::500-510");

        t = new Tracker(null);
        at = Feed(t, T0, 20, "game", "REPO", false);
        t.GameClosed = true;
        at = Feed(t, at, 0.1, "computer", "", false);
        Is("closing a game ends it right away", Show(t) + " then " + t.Showing.Kind, "g:REPO:0-20 then computer");

        t = new Tracker(null);
        at = Feed(t, T0, 0.5, "computer", "", false);
        t.Stop();
        Is("under a minute is dropped", Show(t), "");

        string dir = Path.Combine(Path.GetTempPath(), "questlogpc-" + Guid.NewGuid().ToString("N"));
        t = new Tracker(dir);
        at = Feed(t, T0, 20, "game", "Marvel's Spider-Man 2 é", false);
        at = Feed(t, at, 10, "computer", "", false);
        t.SaveCurrent();
        Is("sessions survive a crash", Show(new Tracker(dir)), "g:Marvel's Spider-Man 2 é:0-20 c::20-30");
        Directory.Delete(dir, true);

        Is("a controller lying there doesn't count", Pads.Moved(new byte[] { 1, 128, 127, 128, 126, 0, 0, 10 }, new byte[] { 1, 130, 125, 128, 127, 0, 0, 200 }), false);
        Is("nor over Bluetooth, with its counter running", Pads.Moved(new byte[] { 0x31, 16, 128, 127, 128, 126, 0, 0 }, new byte[] { 0x31, 240, 129, 127, 128, 125, 0, 0 }), false);
        Is("moving a stick counts", Pads.Moved(new byte[] { 1, 128, 127, 128, 126, 0, 0, 10 }, new byte[] { 1, 200, 127, 128, 126, 0, 0, 11 }), true);
        Is("moving a stick over Bluetooth counts", Pads.Moved(new byte[] { 0x31, 16, 128, 127, 128, 126, 0, 0 }, new byte[] { 0x31, 32, 40, 127, 128, 126, 0, 0 }), true);

        HashSet<string> win = new HashSet<string> { @"e:\games\rimworld\rimworldwin64.exe" };
        Is("Steam game", Games.IsGame(@"E:\SteamLibrary\steamapps\common\PEAK\PEAK.exe", win), true);
        Is("Steam game's name", Games.NameOf(@"E:\SteamLibrary\steamapps\common\Half Sword Demo\HalfSwordUE5\Binaries\Win64\x.exe"), "Half Sword Demo");
        Is("Windows' own list", Games.IsGame(@"E:\Games\RimWorld\RimWorldWin64.exe", win), true);
        Is("Minecraft", Games.IsGame(@"C:\Users\a\curseforge\minecraft\Install\runtime\bin\javaw.exe", win), true);
        Is("Wallpaper Engine isn't a game", Games.IsGame(@"C:\Steam\steamapps\common\wallpaper_engine\ui32.exe", win), false);
        Is("Epic's launcher isn't a game", Games.IsGame(@"C:\Program Files\Epic Games\Launcher\Portal\EpicGamesLauncher.exe", win), false);
        Is("a browser isn't a game", Games.IsGame(@"C:\Program Files\Google\Chrome\Application\chrome.exe", win), false);
        Reminders();
        return bad;
    }

    /// <summary>runs the reminder rules over minutes of use; returns the minutes it asked the phone at</summary>
    static string Remind(Reminders r, ref long at, double mins, bool inUse, string game, long breakEnds)
    {
        List<string> l = new List<string>();
        for (long end = at + (long)(mins * M); at < end; at += 2 * S)
            if (r.Due(at, inUse, game))
            {
                l.Add(((at - T0) / M).ToString());
                if (breakEnds > at) r.BreakRunning(at, breakEnds); else r.Shown(at);
            }
        return string.Join(" ", l.ToArray());
    }

    static void Reminders()
    {
        Reminders r = new Reminders();
        long at = T0;
        Is("on the computer: after 10 min, then every 30", Remind(r, ref at, 75, true, null, 0), "10 40 70");

        r = new Reminders();
        at = T0;
        Is("a game starting asks at once", Remind(r, ref at, 12, true, "REPO", 0), "0");
        Is("and then every 30", Remind(r, ref at, 20, true, "REPO", 0), "30");

        r = new Reminders();
        at = T0;
        string got = Remind(r, ref at, 3, true, null, 0) + "|" + Remind(r, ref at, 1, true, "REPO", 0);
        Is("starting a game after a few minutes on the PC", got, "|3");

        r = new Reminders();
        at = T0;
        got = Remind(r, ref at, 10.1, true, null, 0) + "|" + Remind(r, ref at, 2, true, "PEAK", 0);
        Is("no second reminder for a game started just after one", got, "10|");

        r = new Reminders();
        at = T0;
        Is("a break timer running: nothing until 10 min after it rings", Remind(r, ref at, 60, true, null, T0 + 25 * M), "10 35");

        r = new Reminders();
        at = T0;
        got = Remind(r, ref at, 8, true, null, 0) + "|" + Remind(r, ref at, 6, false, null, 0) + "|" + Remind(r, ref at, 12, true, null, 0);
        Is("time away starts it over", got, "||24");

        r = new Reminders();
        at = T0;
        got = Remind(r, ref at, 8, true, null, 0) + "|" + Remind(r, ref at, 2, false, null, 0) + "|" + Remind(r, ref at, 2, true, null, 0);
        Is("a short pause doesn't", got, "||10");
    }
}
