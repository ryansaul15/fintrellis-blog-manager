import { useEffect, useRef, useState } from "react";
import type { Post, PostInput } from "../api/posts";
import { postFields, postValues } from "./post-fields";

type Props = {
  original: Post;
  draft: PostInput;
  latest: Post;
  onContinue: (values: PostInput) => void;
  onCancel: () => void;
};

type Choice = "draft" | "latest";

export function PostConflictReview({ original, draft, latest, onContinue, onCancel }: Props) {
  const [choices, setChoices] = useState<Partial<Record<keyof PostInput, Choice>>>({});
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const conflicts = postFields.filter(({ key }) => {
    const mine = draft[key].trim();
    return mine !== original[key] && latest[key] !== original[key] && mine !== latest[key];
  });
  const allResolved = conflicts.every(({ key }) => choices[key] !== undefined);

  function continueEditing() {
    if (!allResolved) return;
    const values = postValues(latest);
    for (const { key } of postFields) {
      if (latest[key] === original[key] || choices[key] === "draft") {
        values[key] = draft[key];
      }
    }
    dialog.current?.close();
    onContinue(values);
  }

  function cancel() {
    dialog.current?.close();
    onCancel();
  }

  return (
    <dialog className="action-dialog review-dialog" ref={dialog} aria-labelledby="review-title" onCancel={(event) => {
      event.preventDefault();
      cancel();
    }}>
      <h2 id="review-title">Review changes</h2>
      <p>{conflicts.length > 0
        ? "These fields changed in both versions. Choose which value to keep."
        : "Your changes can be combined with the latest version. Review the result before saving."}</p>
      {conflicts.map(({ key, label }) => (
        <fieldset className="conflict-field" key={key}>
          <legend>{label}</legend>
          <div className="conflict-options">
            {(["draft", "latest"] as const).map((choice) => (
              <label className="conflict-option" key={choice}>
                <span className="conflict-choice">
                  <input
                    type="radio"
                    aria-label={choice === "draft" ? "Your draft" : "Latest saved"}
                    name={`conflict-${key}`}
                    checked={choices[key] === choice}
                    onChange={() => setChoices((previous) => ({ ...previous, [key]: choice }))}
                  />
                  {choice === "draft" ? "Your draft" : "Latest saved"}
                </span>
                <span className="conflict-value" tabIndex={key === "content" ? 0 : undefined}>{(choice === "draft" ? draft : latest)[key] || "Empty"}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="dialog-actions">
        <button className="button button-secondary" type="button" onClick={cancel}>Back to draft</button>
        <button className="button button-primary" type="button" onClick={continueEditing} disabled={!allResolved}>Continue editing</button>
      </div>
    </dialog>
  );
}
