package com.questlog.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Finds the Questlog PC helper on the Wi-Fi and fetches the sessions it recorded; runs the listener that lets the PC start break timers. */
@CapacitorPlugin(name = "PcLink")
public class PcLinkPlugin extends Plugin {
    /** the app's plugin while it's open, so a break started from the PC shows up at once */
    static volatile PcLinkPlugin live;

    @Override
    public void load() {
        live = this;
    }

    @Override
    protected void handleOnDestroy() {
        if (live == this) live = null;
        super.handleOnDestroy();
    }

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
            try {
                PcNet.Result r = PcNet.fetch(getContext(), code, known, from);
                JSObject o = new JSObject();
                o.put("host", r.host);
                o.put("json", r.json);
                call.resolve(o);
            } catch (PcNet.NoWifi e) {
                call.reject("Not on Wi-Fi", "NO_WIFI");
            } catch (PcClient.WrongCode e) {
                call.reject("Code not accepted", "WRONG_CODE");
            } catch (PcNet.NotFound e) {
                call.reject("PC not found", "NOT_FOUND");
            }
        }, "pc-link").start();
    }

    /** {code, host}: keep listening for the PC while on home Wi-Fi (or stop, with no code) */
    @PluginMethod
    public void watch(PluginCall call) {
        PcWatchService.link(getContext(), call.getString("code", ""), call.getString("host", ""));
        call.resolve();
    }

    /** {usual, ends: text ms}: what the PC is told when it asks whether a break timer is running */
    @PluginMethod
    public void setBreakState(PluginCall call) {
        long ends;
        try {
            ends = Long.parseLong(call.getString("ends", "0"));
        } catch (NumberFormatException e) {
            ends = 0;
        }
        PcWatchService.setBreakState(getContext(), call.getInt("usual", 15), ends);
        call.resolve();
    }

    /** -> {json: [{id, startedAt, endsAt, min}]}: break timers the PC started since the app last looked */
    @PluginMethod
    public void takeBreaks(PluginCall call) {
        JSObject r = new JSObject();
        r.put("json", PcWatchService.takeBreaks(getContext()));
        call.resolve(r);
    }

    void breakStarted() {
        notifyListeners("pcBreak", new JSObject());
    }
}
