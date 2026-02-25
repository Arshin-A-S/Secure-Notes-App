import { useState } from "react";

interface Props {
  mode: "setup" | "login";
  onSubmit: (password: string) => void;
  onRecover: (recoveryKey: string) => void;
}

export default function LockScreen({ mode, onSubmit, onRecover }: Props) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryKey, setRecoveryKey] = useState("");

  const handleSubmit = () => {
    if (!password) return;

    if (mode === "setup" && password !== confirm) {
      alert("Passwords do not match");
      return;
    }

    onSubmit(password);
  };

  const handleRecovery = () => {
    if (!recoveryKey) return;
    onRecover(recoveryKey);
    setRecoveryMode(false);
  };

  return (
    <div className="h-screen flex items-center justify-center bg-background text-white">
      <div className="bg-surface p-8 rounded-2xl shadow-2xl w-96">
        {!recoveryMode ? (
          <>
            <h1 className="text-2xl font-bold mb-6 text-center">
              {mode === "setup"
                ? "Set Master Password 🔐"
                : "Enter Master Password 🔐"}
            </h1>

            <input
              type="password"
              placeholder="Enter password"
              className="w-full p-3 rounded-lg bg-gray-800 text-white outline-none mb-4"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {mode === "setup" && (
              <input
                type="password"
                placeholder="Confirm password"
                className="w-full p-3 rounded-lg bg-gray-800 text-white outline-none mb-4"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            )}

            <button
              onClick={handleSubmit}
              className="w-full bg-primary py-3 rounded-lg hover:bg-accent transition"
            >
              {mode === "setup" ? "Create Password" : "Unlock"}
            </button>

            {mode === "login" && (
              <button
                onClick={() => setRecoveryMode(true)}
                className="w-full mt-4 text-sm text-purple-400 hover:underline"
              >
                Use Recovery Key
              </button>
            )}
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold mb-6 text-center">
              Enter Recovery Key 🔑
            </h1>

            <textarea
              placeholder="Paste your recovery key"
              className="w-full p-3 rounded-lg bg-gray-800 text-white outline-none mb-4"
              value={recoveryKey}
              onChange={(e) => setRecoveryKey(e.target.value)}
            />

            <button
              onClick={handleRecovery}
              className="w-full bg-primary py-3 rounded-lg hover:bg-accent transition"
            >
              Recover Vault
            </button>

            <button
              onClick={() => setRecoveryMode(false)}
              className="w-full mt-4 text-sm text-gray-400 hover:underline"
            >
              Back to Login
            </button>
          </>
        )}
      </div>
    </div>
  );
}