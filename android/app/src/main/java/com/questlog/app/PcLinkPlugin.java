package com.questlog.app;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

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

/** Finds the Questlog PC helper on the Wi-Fi and fetches the sessions it recorded. */
@CapacitorPlugin(name = "PcLink")
public class PcLinkPlugin extends Plugin {

    /** {code, from (ms, as text), host?} -> {host, json}. Error codes: NOT_FOUND, WRONG_CODE, NO_WIFI */
    @PluginMethod
    public void fetch(PluginCall call) {
        String code = call.getString("code", "");
        String known = call.getString("host", "");
        long from;
        try {
            from = Long.parseLong(call.getString("from", "0")); // text: numbers this big don't survive the bridge reliably
        } catch (NumberFormatException e) {
            call.reject("bad from");
            return;
        }
        new Thread(() -> {
            Network wifi = wifi();
            if (wifi == null) {
                call.reject("Not on Wi-Fi", "NO_WIFI");
                return;
            }
            boolean wrong = false;
            Set<String> tried = new LinkedHashSet<>();
            // where it was last time first; if that fails its address may have changed, so look for it
            for (int round = 0; round < 2; round++) {
                Set<String> hosts = round == 0 ? (known.isEmpty() ? Collections.<String>emptySet() : Collections.singleton(known)) : discover(wifi);
                for (String host : hosts) {
                    if (!tried.add(host)) continue;
                    try {
                        Socket s = new Socket();
                        bind(() -> wifi.bindSocket(s));
                        String json = PcClient.fetch(s, host, PcClient.PORT, code, from);
                        JSObject r = new JSObject();
                        r.put("host", host);
                        r.put("json", json);
                        call.resolve(r);
                        return;
                    } catch (PcClient.WrongCode e) {
                        wrong = true;
                    } catch (Exception ignored) {
                    }
                }
            }
            if (wrong) call.reject("Code not accepted", "WRONG_CODE");
            else call.reject("PC not found", "NOT_FOUND");
        }, "pc-link").start();
    }

    private Network wifi() {
        ConnectivityManager cm = (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
        for (Network n : cm.getAllNetworks()) {
            NetworkCapabilities c = cm.getNetworkCapabilities(n);
            if (c != null && !c.hasTransport(NetworkCapabilities.TRANSPORT_VPN) && (c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) || c.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET))) return n;
        }
        return null;
    }

    private interface Bind {
        void run() throws Exception;
    }

    /** a VPN on the phone may forbid going around it; then just try the normal way */
    private static void bind(Bind b) {
        try {
            b.run();
        } catch (Exception ignored) {
        }
    }

    /** shout on the Wi-Fi and collect who answers */
    private Set<String> discover(Network wifi) {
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
