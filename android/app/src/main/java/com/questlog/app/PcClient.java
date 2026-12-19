package com.questlog.app;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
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
