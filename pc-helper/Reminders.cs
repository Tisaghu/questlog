// When to remind you to set a break timer: when a game starts, after 10 minutes on the PC, then every 30,
// unless the phone says one is running. Time away from the PC (5 minutes or more) starts it over.
namespace QuestlogPC
{
    public class Reminders
    {
        public const long Away = 5 * Tracker.Min, First = 10 * Tracker.Min, Every = 30 * Tracker.Min, AfterBreak = 10 * Tracker.Min, GameGap = 5 * Tracker.Min;
        long lastSeen = -1, lastShown = -1, next = -1;
        string game;
        public long ActiveSince = -1;
        /// <summary>the reason for the latest Due: a game that just started, or null for time on the PC</summary>
        public string StartedGame;

        /// <summary>called every couple of seconds; true = time to ask the phone whether a break timer is running</summary>
        public bool Due(long now, bool inUse, string playing)
        {
            if (!inUse)
            {
                if (lastSeen >= 0 && now - lastSeen >= Away) { ActiveSince = -1; game = null; next = -1; }
                return false;
            }
            if (ActiveSince < 0 || now - lastSeen >= Away) { ActiveSince = now; next = now + First; game = null; }
            lastSeen = now;
            StartedGame = null;
            if (playing != game)
            {
                game = playing;
                if (playing != null && (lastShown < 0 || now - lastShown >= GameGap)) { StartedGame = playing; return true; }
            }
            return now >= next;
        }

        /// <summary>the reminder was shown (or dismissed with Not now)</summary>
        public void Shown(long now) { lastShown = now; next = now + Every; }

        /// <summary>a break timer is running until `ends`: nothing until a while after it rings</summary>
        public void BreakRunning(long now, long ends) { next = (ends > now ? ends : now) + AfterBreak; }
    }
}
