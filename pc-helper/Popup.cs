// A small silent message in the corner. Windows mutes ordinary notifications during full-screen games, so this is our own.
// It never takes focus and clicks go through it, so it can't disturb a game. One with buttons (Ask) takes clicks, still without taking focus.
using System;
using System.Drawing;
using System.Windows.Forms;

namespace QuestlogPC
{
    public class Popup : Form
    {
        static Popup open;
        readonly Timer life = new Timer();
        readonly bool buttons;

        protected override bool ShowWithoutActivation { get { return true; } }
        protected override CreateParams CreateParams
        {
            get
            {
                CreateParams p = base.CreateParams;
                p.ExStyle |= 0x8 | 0x80 | 0x08000000; // topmost, not in alt-tab, never focused
                if (!buttons) p.ExStyle |= 0x20; // click-through
                return p;
            }
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == 0x21) { m.Result = (IntPtr)3; return; } // WM_MOUSEACTIVATE: MA_NOACTIVATE, a click mustn't pull focus out of a game
            base.WndProc(ref m);
        }

        Popup(Image icon, Color edge, string title, string detail, string[] labels, Action<int> pick)
        {
            buttons = labels != null && labels.Length > 0;
            bool two = !string.IsNullOrEmpty(detail);
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            ClientSize = new Size(310, two ? 64 : 52);
            BackColor = Color.FromArgb(28, 24, 46);
            Opacity = 0.96;
            Controls.Add(new Panel { BackColor = edge, Bounds = new Rectangle(0, 0, 4, Height) });
            Controls.Add(new PictureBox { Image = icon, SizeMode = PictureBoxSizeMode.Zoom, Bounds = new Rectangle(16, (Height - 32) / 2, 32, 32) });
            Controls.Add(Line(title, 10f, FontStyle.Bold, Color.White, two ? 11 : 16));
            if (two) Controls.Add(Line(detail, 9f, FontStyle.Regular, Color.FromArgb(180, 175, 200), 33));
            if (buttons)
            {
                // room for the detail to wrap onto a second line, and for the buttons
                ClientSize = new Size(ClientSize.Width, ClientSize.Height + 38 + (two ? 17 : 0));
                Controls[0].Height = Height;
                if (two) Controls[3].Height = 38;
                int x = 58;
                for (int i = 0; i < labels.Length; i++)
                {
                    int n = i;
                    bool main = i == 0;
                    Label b = new Label
                    {
                        Text = labels[i], UseMnemonic = false, TextAlign = ContentAlignment.MiddleCenter, Cursor = Cursors.Hand,
                        Font = new Font("Segoe UI", 9f, main ? FontStyle.Bold : FontStyle.Regular),
                        BackColor = main ? edge : Color.FromArgb(52, 46, 78), ForeColor = Color.White,
                    };
                    b.Size = new Size(TextRenderer.MeasureText(b.Text, b.Font).Width + 18, 26);
                    b.Location = new Point(x, ClientSize.Height - 36);
                    x += b.Width + 6;
                    Color rest = b.BackColor;
                    b.MouseEnter += delegate { b.BackColor = ControlPaint.Light(rest, 0.25f); };
                    b.MouseLeave += delegate { b.BackColor = rest; };
                    b.Click += delegate { Close(); pick(n); };
                    Controls.Add(b);
                }
            }
            Rectangle area = Screen.PrimaryScreen.WorkingArea;
            Location = new Point(area.Right - Width - 12, area.Bottom - Height - 12);
            life.Interval = buttons ? 20000 : 4500;
            life.Tick += delegate
            {
                // not while the pointer is on it, about to click
                if (buttons && Bounds.Contains(Cursor.Position)) return;
                Close();
            };
        }

        static Label Line(string s, float size, FontStyle style, Color color, int y)
        {
            return new Label { Text = s, UseMnemonic = false, AutoEllipsis = true, Font = new Font("Segoe UI", size, style), ForeColor = color, Bounds = new Rectangle(58, y, 244, 21) };
        }

        public static void Say(Image icon, Color edge, string title, string detail)
        {
            Show(new Popup(icon, edge, title, detail, null, null));
        }

        /// <summary>with buttons; pick gets the number of the one clicked. Going away by itself counts as no answer.</summary>
        public static void Ask(Image icon, Color edge, string title, string detail, string[] labels, Action<int> pick)
        {
            Show(new Popup(icon, edge, title, detail, labels, pick));
        }

        /// <summary>a question stays up when a plain message would replace it</summary>
        public static bool Asking { get { return open != null && !open.IsDisposed && open.buttons; } }

        static void Show(Popup p)
        {
            if (open != null && !open.IsDisposed) open.Close();
            open = p;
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
