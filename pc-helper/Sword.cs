// The app's sword icon (android ic_launcher_fg.xml), drawn bolder so it reads at tray size.
using System.Drawing;
using System.Drawing.Drawing2D;

namespace QuestlogPC
{
    public static class Sword
    {
        public static Bitmap Draw(Color from, Color to)
        {
            Bitmap b = new Bitmap(32, 32);
            using (Graphics g = Graphics.FromImage(b))
            using (GraphicsPath tile = new GraphicsPath())
            using (LinearGradientBrush bg = new LinearGradientBrush(new Rectangle(-1, -1, 34, 34), from, to, 45f))
            using (SolidBrush steel = new SolidBrush(Color.FromArgb(255, 243, 196)))
            using (SolidBrush gold = new SolidBrush(Color.FromArgb(251, 191, 36)))
            using (SolidBrush grip = new SolidBrush(Color.FromArgb(91, 58, 34)))
            using (Pen edge = new Pen(Color.FromArgb(120, 70, 20, 5), 1f))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                tile.AddArc(0, 0, 14, 14, 180, 90);
                tile.AddArc(18, 0, 14, 14, 270, 90);
                tile.AddArc(18, 18, 14, 14, 0, 90);
                tile.AddArc(0, 18, 14, 14, 90, 90);
                tile.CloseFigure();
                g.FillPath(bg, tile);
                PointF[] blade = { new PointF(13, 6.5f), new PointF(16, 2), new PointF(19, 6.5f), new PointF(19, 20), new PointF(13, 20) };
                g.FillPolygon(steel, blade);
                g.DrawPolygon(edge, blade);
                g.FillRectangle(grip, 14, 22, 4, 5);
                g.FillRectangle(gold, 8, 19, 16, 4);
                g.DrawRectangle(edge, 8, 19, 16, 4);
                g.FillEllipse(gold, 13, 25.5f, 6, 5);
            }
            return b;
        }

        public static Icon Icon(Color from, Color to)
        {
            using (Bitmap b = Draw(from, to)) return System.Drawing.Icon.FromHandle(b.GetHicon());
        }
    }
}
