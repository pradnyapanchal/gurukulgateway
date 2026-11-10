"use client";
import { useEffect, useState } from "react";
import { btn, input } from "@/components/admin/ui";
import { Spinner } from "@/components/ui/Loading";
import { api, ApiFail } from "@/lib/admin-api";

type Step = "idle" | "sent" | "done";

/** Email authentication with a 6-digit code.
 *  mode="register": asks for a new email, proves it, and puts the proof in a hidden `emailProof` field of the surrounding form.
 *  mode="me": verifies the signed-in user's own email (used before applying for admission). */
export default function EmailVerify(
  props: Readonly<
    | { mode: "register"; errors?: Record<string, string[]> | undefined }
    | { mode: "me"; email: string; onVerified: () => void }
  >,
) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [proof, setProof] = useState("");
  const [step, setStep] = useState<Step>("idle");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const target = props.mode === "me" ? props.email : email;

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setErr(
        e instanceof ApiFail ? e.message : "Network error, please try again",
      );
    } finally {
      setBusy(false);
    }
  }
  const send = () =>
    run(async () => {
      await (props.mode === "me" ?
        api("/auth/email/send-me", "POST")
      : api("/auth/email/send", "POST", { email }));
      setStep("sent");
      setWait(30);
      setMsg(
        `We sent a 6-digit code to ${target}. It is valid for 10 minutes.`,
      );
    });
  const verify = () =>
    run(async () => {
      if (props.mode === "me") {
        await api("/auth/email/verify-me", "POST", { code });
        setStep("done");
        props.onVerified();
        return;
      }
      const r = await api<{ data: { proof: string } }>(
        "/auth/email/verify",
        "POST",
        { email, code },
      );
      setProof(r.data.proof);
      setStep("done");
      setMsg("Email verified");
    });
  const changeEmail = (v: string) => {
    setEmail(v);
    setStep("idle");
    setProof("");
    setCode("");
    setMsg(null);
  };

  return (
    <div className="space-y-2">
      {props.mode === "register" && (
        <label className="block text-sm font-medium text-slate-700">
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => changeEmail(e.target.value)}
            className={`${input} mt-1`}
          />
          {props.errors?.["email"]?.[0] && (
            <span className="mt-1 block text-xs text-rose-700">
              {props.errors["email"][0]}
            </span>
          )}
        </label>
      )}
      {props.mode === "register" && (
        <input type="hidden" name="emailProof" value={proof} />
      )}
      {step === "done" ?
        <p
          className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700"
          role="status"
        >
          ✓ {target} is verified
        </p>
      : <div className="space-y-2 rounded-xl border border-(--ad-line) bg-slate-50 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={btn}
              disabled={
                busy ||
                wait > 0 ||
                (props.mode === "register" && !/^\S+@\S+\.\S+$/.test(email))
              }
              onClick={send}
            >
              {step === "idle" ?
                "Send verification code"
              : wait > 0 ?
                `Resend in ${wait}s`
              : "Resend code"}
            </button>
            {props.mode === "me" && (
              <span className="text-xs text-slate-500">to {props.email}</span>
            )}
          </div>
          {step === "sent" && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit code"
                aria-label="Verification code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className={`${input} w-36`}
              />
              <button
                type="button"
                className={`${btn} inline-flex items-center gap-1.5`}
                disabled={busy || code.length !== 6}
                onClick={verify}
              >
                {busy && <Spinner />}
                {busy ? "Verifying…" : "Verify"}
              </button>
            </div>
          )}
        </div>
      }
      {msg && step !== "done" && (
        <p className="text-xs text-slate-600" role="status">
          {msg}
        </p>
      )}
      {err && (
        <p className="text-xs text-rose-700" role="alert">
          {err}
        </p>
      )}
      {props.mode === "register" && props.errors?.["emailProof"]?.[0] && (
        <p className="text-xs text-rose-700">{props.errors["emailProof"][0]}</p>
      )}
    </div>
  );
}
