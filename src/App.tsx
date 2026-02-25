import { useEffect, useState } from "react";
import LockScreen from "./components/LockScreen";
import NotesScreen from "./components/NotesScreen";
import {
  derivePasswordKey,
  generateVaultKey,
  encryptData,
  decryptData,
} from "./utils/crypto";

export default function App() {
  const [unlocked, setUnlocked] = useState(false);
  const [vaultKey, setVaultKey] = useState<Uint8Array | null>(null);
  const [recoveredVaultKey, setRecoveredVaultKey] = useState<Uint8Array | null>(null);

  const vaultExists = !!localStorage.getItem("secure-notes-vault");

  const mode: "setup" | "login" =
    recoveredVaultKey ? "setup" : vaultExists ? "login" : "setup";

  const handleUnlock = async (password: string) => {
    if (!password) return;

    let salt = localStorage.getItem("secure-notes-salt");
    let encryptedVault = localStorage.getItem("secure-notes-vault");

    if (!salt) {
      salt = crypto.randomUUID();
      localStorage.setItem("secure-notes-salt", salt);
    }

    const passwordKey = await derivePasswordKey(password, salt);

    // Setup or Reset
    if (!encryptedVault || recoveredVaultKey) {
      const newVaultKey = recoveredVaultKey || generateVaultKey();

      const encrypted = await encryptData(newVaultKey, passwordKey);
      localStorage.setItem("secure-notes-vault", encrypted);

      if (!recoveredVaultKey) {
        alert(
          "IMPORTANT: Save this Recovery Key somewhere safe:\n\n" +
            Array.from(newVaultKey)
              .map((b) => b.toString(16).padStart(2, "0"))
              .join("")
        );
      }

      setRecoveredVaultKey(null);
      setVaultKey(newVaultKey);
      setUnlocked(true);
      return;
    }

    // Normal login
    try {
      const decrypted = await decryptData(encryptedVault!, passwordKey);
      setVaultKey(decrypted);
      setUnlocked(true);
    } catch {
      alert("Incorrect password");
    }
  };

  const handleRecovery = (hexKey: string) => {
    if (!/^[0-9a-fA-F]{64}$/.test(hexKey)) {
      alert("Invalid recovery key");
      return;
    }

    const bytes = new Uint8Array(
      hexKey.match(/.{1,2}/g)!.map((b) => parseInt(b, 16))
    );

    setRecoveredVaultKey(bytes);
    alert("Recovery successful. Please set a new password.");
  };

  const handleLogout = () => {
    setVaultKey(null);
    setUnlocked(false);
  };

  //AUTO LOCK AFTER 2 MINUTES
  useEffect(() => {
    if (!unlocked) return;

    let timeoutId: number;

    const resetTimer = () => {
      window.clearTimeout(timeoutId);

      timeoutId = window.setTimeout(() => {
        handleLogout();
        alert("Session locked due to inactivity.");
      }, 2 * 60 * 1000); // 2 minutes
    };

    const events = ["mousemove", "keydown", "click", "scroll"];

    events.forEach((event) =>
      window.addEventListener(event, resetTimer)
    );

    resetTimer(); // start timer immediately

    return () => {
      window.clearTimeout(timeoutId);
      events.forEach((event) =>
        window.removeEventListener(event, resetTimer)
      );
    };
  }, [unlocked]);

  if (!unlocked || !vaultKey) {
    return (
      <LockScreen
        mode={mode}
        onSubmit={handleUnlock}
        onRecover={handleRecovery}
      />
    );
  }

  return (
    <NotesScreen
      vaultKey={vaultKey}
      onLogout={handleLogout}
    />
  );
}