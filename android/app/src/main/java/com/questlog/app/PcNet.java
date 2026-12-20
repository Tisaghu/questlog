package com.questlog.app;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.LinkProperties;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.RouteInfo;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Set;

/** Wi-Fi helpers for reaching the PC, shared by the app (PcLinkPlugin) and the background listener (PcWatchService). */
final class PcNet {
    private PcNet() {}

    static final class Result {
        final String host, json;

        Result(String host, String json) {
            this.host = host;
            this.json = json;
        }
    }

    static final class NoWifi extends Exception {}

    static final class NotFound extends Exception {}

    /** sessions since `from`. Tries where the PC was last time first; if that fails its address may have changed, so look for it. */
    static Result fetch(Context ctx, String code, String known, long from) throws NoWifi, NotFound, PcClient.WrongCode {
        Network wifi = wifi(ctx);
        if (wifi == null) throw new NoWifi();
        boolean wrong = false;
        Set<String> tried = new LinkedHashSet<>();
        for (int round = 0; round < 2; round++) {
            Set<String> hosts = round == 0 ? (known == null || known.isEmpty() ? Collections.<String>emptySet() : Collections.singleton(known)) : discover(wifi);
            for (String host : hosts) {
                if (!tried.add(host)) continue;
                try {
                    Socket s = new Socket();
                    bind(() -> wifi.bindSocket(s));
                    return new Result(host, PcClient.fetch(s, host, PcClient.PORT, code, from));
                } catch (PcClient.WrongCode e) {
                    wrong = true;
                } catch (Exception ignored) {
                }
            }
        }
        if (wrong) throw new PcClient.WrongCode();
        throw new NotFound();
    }

    static Network wifi(Context ctx) {
        ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
        for (Network n : cm.getAllNetworks()) if (isWifi(cm, n)) return n;
        return null;
    }

    static boolean isWifi(ConnectivityManager cm, Network n) {
        NetworkCapabilities c = cm.getNetworkCapabilities(n);
        return c != null && !c.hasTransport(NetworkCapabilities.TRANSPORT_VPN) && (c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) || c.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET));
    }

    /** the router's address: tells one Wi-Fi from another without needing location access for its name */
    static String gateway(Context ctx, Network n) {
        if (n == null) return null;
        ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
        LinkProperties lp = cm.getLinkProperties(n);
        if (lp == null) return null;
        for (RouteInfo r : lp.getRoutes())
            if (r.isDefaultRoute() && r.hasGateway() && r.getGateway() != null) return r.getGateway().getHostAddress();
        return null;
    }

    interface Bind {
        void run() throws Exception;
    }

    /** a VPN on the phone may forbid going around it; then just try the normal way */
    static void bind(Bind b) {
        try {
            b.run();
        } catch (Exception ignored) {
        }
    }

    /** shout on the Wi-Fi and collect who answers */
    private static Set<String> discover(Network wifi) {
        Set<String> found = new LinkedHashSet<>();
        try (DatagramSocket s = new DatagramSocket()) {
            bind(() -> wifi.bindSocket(s));
            s.setBroadcast(true);
            Set<InetAddress> to = new LinkedHashSet<>();
            to.add(InetAddress.getByName("255.255.255.255"));
            for (NetworkInterface nic : Collections.list(NetworkInterface.getNetworkInterfaces()))
                if (nic.isUp() && !nic.isLoopback())
                    for (InterfaceAddress a : nic.getInterfaceAddresses()) if (a.getBroadcast() != null) to.add(a.getBroadcast());
            byte[] ask = "QUESTLOG-PC?".getBytes(StandardCharsets.US_ASCII);
            s.setSoTimeout(700);
            // Wi-Fi drops broadcasts now and then, so ask up to three times
            for (int i = 0; i < 3 && found.isEmpty(); i++) {
                for (InetAddress a : to) bind(() -> s.send(new DatagramPacket(ask, ask.length, a, PcClient.PORT)));
                try {
                    for (;;) {
                        DatagramPacket p = new DatagramPacket(new byte[64], 64);
                        s.receive(p);
                        if (new String(p.getData(), 0, p.getLength(), StandardCharsets.US_ASCII).equals("QUESTLOG-PC!")) found.add(p.getAddress().getHostAddress());
                    }
                } catch (SocketTimeoutException done) {
                    // nobody else
                }
            }
        } catch (Exception ignored) {
        }
        return found;
    }
}
