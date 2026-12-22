import { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { libelleTacheValide } from "@/lib/regles-metier";
import type { Tache } from "@/lib/api";
import { useSoumission } from "./useSoumission";

type Props = {
  lotNom: string;
  taches: Tache[];
  isLoading: boolean;
  onToggle: (tache: Tache) => void;
  onRename: (tache: Tache, libelle: string) => Promise<unknown>;
  onDelete: (tache: Tache) => void;
  onAdd: (libelle: string) => void;
};

function TacheEditForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial: string;
  onSubmit: (libelle: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [libelle, setLibelle] = useState(initial);
  const { enCours, echec, soumettre } = useSoumission();
  const valide = libelleTacheValide(libelle);

  return (
    <form
      className="flex-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (valide) void soumettre(() => onSubmit(libelle.trim()));
      }}
    >
      <fieldset
        disabled={enCours}
        className="flex flex-wrap items-center gap-1"
      >
        <Input
          autoFocus
          className="flex-1"
          value={libelle}
          onChange={(e) => setLibelle(e.target.value)}
          aria-label="Libellé de la tâche"
          aria-invalid={!valide}
        />
        <Button
          type="submit"
          size="icon"
          variant="ghost"
          aria-label="Enregistrer le libellé"
          disabled={!valide}
        >
          <Check size={14} />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Annuler la modification"
          onClick={onCancel}
        >
          <X size={14} />
        </Button>
        {echec && (
          <p
            role="alert"
            className="w-full text-xs"
            style={{ color: "var(--color-destructive)" }}
          >
            L'enregistrement a échoué. Votre saisie est conservée, réessayez.
          </p>
        )}
      </fieldset>
    </form>
  );
}

export function TacheListView({
  lotNom,
  taches,
  isLoading,
  onToggle,
  onRename,
  onDelete,
  onAdd,
}: Props) {
  // Objet et non id : un enregistrement tardif ne referme pas l'édition ouverte entre-temps sur un autre élément.
  const [editing, setEditing] = useState<{ tacheId: string } | null>(null);
  const [newLibelle, setNewLibelle] = useState("");

  const faites = taches.filter((t) => t.faite).length;

  async function submitEdit(tache: Tache, libelle: string) {
    if (libelle !== tache.libelle) await onRename(tache, libelle);
    setEditing((e) => (e === editing ? null : e));
  }

  function submitAdd() {
    if (!libelleTacheValide(newLibelle)) return;
    onAdd(newLibelle.trim());
    setNewLibelle("");
  }

  return (
    <section aria-label={`Tâches du lot ${lotNom}`} className="space-y-2">
      <p className="text-xs" style={{ color: "var(--color-muted)" }}>
        {isLoading
          ? "Chargement des tâches…"
          : `Faites : ${faites} / ${taches.length}`}
      </p>

      <ul className="space-y-1">
        {taches.map((tache) => (
          <li key={tache.id} className="flex items-center gap-2 min-h-8">
            <input
              type="checkbox"
              checked={tache.faite}
              onChange={() => onToggle(tache)}
              aria-label={`Marquer « ${tache.libelle} » comme faite`}
              className="size-4 shrink-0"
            />
            {editing?.tacheId === tache.id ? (
              <TacheEditForm
                initial={tache.libelle}
                onSubmit={(libelle) => submitEdit(tache, libelle)}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <>
                <span
                  className={`flex-1 text-sm ${tache.faite ? "line-through" : ""}`}
                  style={{
                    color: tache.faite
                      ? "var(--color-muted)"
                      : "var(--color-text)",
                  }}
                >
                  {tache.libelle}
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Renommer « ${tache.libelle} »`}
                  onClick={() => setEditing({ tacheId: tache.id })}
                >
                  <Pencil size={14} />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Supprimer « ${tache.libelle} »`}
                  onClick={() => onDelete(tache)}
                >
                  <Trash2 size={14} />
                </Button>
              </>
            )}
          </li>
        ))}
      </ul>

      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submitAdd();
        }}
      >
        <Input
          value={newLibelle}
          onChange={(e) => setNewLibelle(e.target.value)}
          placeholder="Nouvelle tâche"
          aria-label={`Nouvelle tâche du lot ${lotNom}`}
        />
        <Button
          type="submit"
          size="sm"
          variant="outline"
          disabled={!libelleTacheValide(newLibelle)}
        >
          <Plus size={14} className="mr-1" />
          Ajouter
        </Button>
      </form>
    </section>
  );
}
