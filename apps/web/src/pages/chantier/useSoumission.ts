import { useState } from "react";

/** État d'un enregistrement : un rejet passe `echec` à vrai, sans toucher à la saisie. */
export function useSoumission() {
  const [enCours, setEnCours] = useState(false);
  const [echec, setEchec] = useState(false);

  async function soumettre(enregistrer: () => void | Promise<void>) {
    if (enCours) return;
    setEnCours(true);
    setEchec(false);
    try {
      await enregistrer();
    } catch {
      setEchec(true);
    } finally {
      setEnCours(false);
    }
  }

  return { enCours, echec, soumettre };
}
