import { useState } from "react";
import headerStyles from "../SectionHeader/SectionHeader.module.css";
import styles from "./UserCard.module.css";

function UserCard({ user, units, unitsError, onSaveUnit, onRemove, canDeactivate = true }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const current = String(user.unitId ?? "");
  const selected = draft ?? current;

  async function save() {
    setSaving(true);
    setError("");
    try {
      await onSaveUnit(user, selected === "" ? null : Number(selected));
      setDraft(null);
    } catch (err) {
      setError(err.response?.data?.message || "Não foi possível salvar a unidade.");
    } finally {
      setSaving(false);
    }
  }

  const hasPhoto = Boolean(user.fotoUrl && !photoFailed);
  const badgeClass = user.role === "Diretoria" ? `${styles.badge} ${styles.director}` : styles.badge;

  return (
    <article className={styles.userCard}>
      <div className={`${styles.avatar} ${hasPhoto ? styles.avatarWithPhoto : ""}`}>
        {hasPhoto
          ? <img
              className={styles.avatarImage}
              src={user.fotoUrl}
              alt={`Foto de ${user.name}`}
              crossOrigin="use-credentials"
              onError={() => setPhotoFailed(true)}
            />
          : user.initial}
      </div>
      <div className={styles.userInfo}>
        <strong>{user.name}</strong>
        <span>{user.email}</span>
      </div>
      <div className={styles.userRole}>
        <span className={badgeClass}>
          <i className="bx bx-shield-quarter" /> {user.role}
        </span>

      </div>
      {canDeactivate && (
        <button
          className={styles.deleteButton}
          type="button"
          aria-label={`Inativar ${user.name}`}
          onClick={() => onRemove(user)}
        >
          <i className="bx bx-trash" />
        </button>
      )}
      {user.role === "Conselheiro" && (
        <>
          <div className={styles.unitEditor}>
            <select aria-label={`Unidade de ${user.name}`} disabled={saving || Boolean(unitsError)}
              value={selected} onChange={event => { setDraft(event.target.value); setError(""); }}>
              <option value="">Sem unidade</option>
              {units.map(unit => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
            </select>
            <button className={`${headerStyles.addButton} ${styles.saveButton}`} type="button" disabled={saving || selected === current || Boolean(unitsError)} onClick={save}>
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </div>
          {(error || unitsError) && <small className={styles.unitError} role="alert">{error || unitsError}</small>}
        </>
      )}
    </article>
  );
}

export default UserCard;
