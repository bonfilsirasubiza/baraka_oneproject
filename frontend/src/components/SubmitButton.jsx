import { useEffect, useRef, useState } from "react";
import { Check, Loader2, RefreshCw } from "lucide-react";
import { cn } from "../lib/cn";

/**
 * Submit / send button with four states:
 *   idle -> pending (spinner) -> sent (only after the server confirms) or error (Try again, retries the same payload).
 * Successful sends show "Sent" for 2.5 seconds, then return to idle.
 */
export default function SubmitButton({
  action, idleLabel = "Send", pendingLabel = "Sending…", sentLabel = "Sent", errorLabel = "Try again",
  icon: Icon, className = "btn-primary", onRetry, resetKey,
}) {
  const [showLabel, setShowLabel] = useState(false);
  const timer = useRef(null);
  const wasSuccess = useRef(false);

  useEffect(() => {
    if (action?.isSuccess && !wasSuccess.current) {
      wasSuccess.current = true;
      setShowLabel(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setShowLabel(false), 2500);
    }
    if (!action?.isSuccess) wasSuccess.current = false;
    return undefined;
  }, [action?.isSuccess, action?.dataUpdatedAt]);

  // Reset the "Sent" state when the parent changes the form key (new message, new item).
  useEffect(() => { setShowLabel(false); wasSuccess.current = false; clearTimeout(timer.current); }, [resetKey]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const pending = Boolean(action?.isPending);
  const failed = Boolean(action?.isError) && !pending;
  const sent = Boolean(action?.isSuccess) && (showLabel || action?.isSuccess);

  const retry = () => {
    if (onRetry) onRetry();
    else if (action?.variables !== undefined) action.mutate(action.variables);
  };

  return (
    <button
      type={failed ? "button" : "submit"}
      className={cn(className, failed && "border-warning/50")}
      disabled={pending}
      aria-live="polite"
      onClick={failed ? retry : undefined}
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {!pending && failed && <RefreshCw className="h-4 w-4" aria-hidden="true" />}
      {!pending && !failed && sent && <Check className="h-4 w-4" aria-hidden="true" />}
      {!pending && !failed && !sent && Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
      {pending ? pendingLabel : failed ? errorLabel : sent && showLabel ? sentLabel : idleLabel}
    </button>
  );
}
