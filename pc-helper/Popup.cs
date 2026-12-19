// A small silent message in the corner. Windows mutes ordinary notifications during full-screen games, so this is our own.
// It never takes focus and clicks go through it, so it can't disturb a game.
using System;
using System.Drawing;
using System.Windows.Forms;

namespace QuestlogPC
{
    public class Popup : Form
    {
        static Popup open;
        readonly Timer life = new Timer();

        protected override bool ShowWithoutActivation { get { return true; } }
        protected override CreateParams CreateParams
        {
            get
            {
                CreateParams p = base.CreateParams;
                p.ExStyle |= 0x8 | 0x20 | 0x80 | 0x08000000; // topmost, click-through, not in alt-tab, never focused
                return p;
            }
        }

        Popup(Image icon, Color edge, string title, string detail)
        {
            bool two = !string.IsNullOrEmpty(detail);
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            ClientSize = new Size(310, two ? 64 : 52);
            BackColor = Color.FromArgb(28, 24, 46);
            Opacity = 0.96;
            Controls.Add(new Panel { BackColor = edge, Bounds = new Rectangle(0, 0, 4, Height) });
            Controls.Add(new PictureBox { Image = icon, SizeMode = PictureBoxSizeMode.Zoom, Bounds = new Rectangle(16, (Height - 32) / 2, 32, 32) });
            Controls.Add(Text(title, 10f, FontStyle.Bold, Color.White, two ? 11 : 16));
            if (two) Controls.Add(Text(detail, 9f, FontStyle.Regular, Color.FromArgb(180, 175, 200), 33));
            Rectangle area = Screen.PrimaryScreen.WorkingArea;
            Location = new Point(area.Right - Width - 12, area.Bottom - Height - 12);
            life.Interval = 4500;
            life.Tick += delegate { Close(); };
        }

        static Label Text(string s, float size, FontStyle style, Color color, int y)
        {
            return new Label { Text = s, UseMnemonic = false, AutoEllipsis = true, Font = new Font("Segoe UI", size, style), ForeColor = color, Bounds = new Rectangle(58, y, 244, 21) };
        }

        public static void Say(Image icon, Color edge, string title, string detail)
        {
            if (open != null && !open.IsDisposed) open.Close();
            open = new Popup(icon, edge, title, detail);
            open.Show();
            open.life.Start();
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing) life.Dispose();
            base.Dispose(disposing);
        }
    }
}
