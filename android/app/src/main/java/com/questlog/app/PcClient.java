package com.questlog.app;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Arrays;

import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.IvParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/** Talks to the Questlog PC helper (pc-helper/Link.cs). No Android classes, so it also runs in a desktop test. */
final class PcClient {
    static final int PORT = 48653;
    private static final int MAX = 8 * 1024 * 1024;

    /** the PC answered, but the pairing code is for another PC (or was mistyped) */
    static final class WrongCode extends IOException {
        WrongCode() {
            super("wrong code");
        }
    }

    private PcClient() {}

    /** sessions that ended after `from`, as JSON. The socket is unconnected, so the caller can tie it to Wi-Fi first. */
    static String fetch(Socket s, String host, int port, String code, long from) throws IOException, GeneralSecurityException {
        try {
            s.connect(new InetSocketAddress(host, port), 2500);
            s.setSoTimeout(6000);
            InputStream in = s.getInputStream();
            String theirs = readLine(in);
            byte[] rnd = new byte[16];
            new SecureRandom().nextBytes(rnd);
            String mine = hex(rnd);
            s.getOutputStream().write((mine + " " + from + " " + mac(code, "phone " + theirs + " " + mine + " " + from) + "\n").getBytes(StandardCharsets.US_ASCII));
            String[] p = readLine(in).split(" ");
            if (p.length != 2) throw new WrongCode();
            byte[] want = mac(code, "pc " + theirs + " " + mine + " " + p[0]).getBytes(StandardCharsets.US_ASCII);
            if (!MessageDigest.isEqual(want, p[1].getBytes(StandardCharsets.US_ASCII))) throw new WrongCode();
            byte[] all = unhex(p[0]);
            Cipher c = Cipher.getInstance("AES/CBC/PKCS5Padding");
            c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key("aes", code), "AES"), new IvParameterSpec(Arrays.copyOf(all, 16)));
            return new String(c.doFinal(all, 16, all.length - 16), StandardCharsets.UTF_8);
        } finally {
            s.close();
        }
    }

    interface Handler {
        /** a verified command from the PC ("status", "break:15") -> the JSON answer */
        String run(String cmd) throws Exception;
    }

    /**
     * The other direction, for the phone's listener (PcWatchService): the PC connects and asks for something.
     * The phone sends a random value, the PC answers "<its random> <command> <mac>", and the phone sends back the
     * encrypted answer with its own mac. Both randoms go into every mac, so a recorded exchange can't be replayed.
     */
    static void serve(InputStream in, OutputStream out, String code, Handler h) throws Exception {
        byte[] rnd = new byte[16];
        new SecureRandom().nextBytes(rnd);
        String mine = hex(rnd);
        out.write((mine + "\n").getBytes(StandardCharsets.US_ASCII));
        out.flush();
        String[] p = readLine(in).split(" ");
        if (p.length != 3 || p[1].length() > 40) {
            out.write("NO\n".getBytes(StandardCharsets.US_ASCII));
            return;
        }
        byte[] want = mac(code, "cmd " + mine + " " + p[0] + " " + p[1]).getBytes(StandardCharsets.US_ASCII);
        if (!MessageDigest.isEqual(want, p[2].getBytes(StandardCharsets.US_ASCII))) {
            out.write("NO\n".getBytes(StandardCharsets.US_ASCII));
            return;
        }
        String body = encrypt(code, h.run(p[1]));
        out.write((body + " " + mac(code, "reply " + mine + " " + p[0] + " " + body) + "\n").getBytes(StandardCharsets.US_ASCII));
        out.flush();
    }

    private static String encrypt(String code, String text) throws GeneralSecurityException {
        byte[] iv = new byte[16];
        new SecureRandom().nextBytes(iv);
        Cipher c = Cipher.getInstance("AES/CBC/PKCS5Padding");
        c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key("aes", code), "AES"), new IvParameterSpec(iv));
        byte[] body = c.doFinal(text.getBytes(StandardCharsets.UTF_8));
        byte[] all = Arrays.copyOf(iv, 16 + body.length);
        System.arraycopy(body, 0, all, 16, body.length);
        return hex(all);
    }

    private static byte[] key(String use, String code) throws GeneralSecurityException {
        return MessageDigest.getInstance("SHA-256").digest(("questlog-pc:" + use + ":" + code).getBytes(StandardCharsets.UTF_8));
    }

    private static String mac(String code, String msg) throws GeneralSecurityException {
        Mac m = Mac.getInstance("HmacSHA256");
        m.init(new SecretKeySpec(key("mac", code), "HmacSHA256"));
        return hex(m.doFinal(msg.getBytes(StandardCharsets.UTF_8)));
    }

    private static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder(b.length * 2);
        for (byte x : b) sb.append(Character.forDigit((x >> 4) & 15, 16)).append(Character.forDigit(x & 15, 16));
        return sb.toString();
    }

    private static byte[] unhex(String s) {
        byte[] b = new byte[s.length() / 2];
        for (int i = 0; i < b.length; i++) b[i] = (byte) ((Character.digit(s.charAt(2 * i), 16) << 4) | Character.digit(s.charAt(2 * i + 1), 16));
        return b;
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) {
            // the PC sends one line and then waits (or closes), so nothing can follow the line break
            boolean end = buf[n - 1] == '\n';
            out.write(buf, 0, end ? n - 1 : n);
            if (end) return out.toString("US-ASCII");
            if (out.size() > MAX) break;
        }
        throw new IOException("connection closed");
    }
}
