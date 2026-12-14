import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Eye, LoaderCircle } from "lucide-react";
import { Link, type To } from "react-router-dom";
import { ApiError, errorMessage, type PostInput } from "../api/posts";

import { postFields } from "./post-fields";

type FieldErrors = Partial<Record<keyof PostInput, string>>;
type Props = {
  values: PostInput;
  dirty: boolean;
  pending: boolean;
  saveBlocked: boolean;
  error: unknown;
  submitLabel: string;
  cancelTo: To;
  cancelState: { postsSearch: string };
  change: (values: PostInput) => void;
  save: (input: PostInput) => void;
};

export function PostForm({ values, dirty, pending, saveBlocked, error, submitLabel, cancelTo, cancelState, change, save }: Props) {
  const preview = useRef<HTMLDialogElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [editedFields, setEditedFields] = useState<Partial<Record<keyof PostInput, boolean>>>({});
  const form = useRef<HTMLFormElement>(null);
  const serverErrors = error instanceof ApiError ? error.problem?.errors : undefined;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || saveBlocked) return;
    const input = { title: values.title.trim(), author: values.author.trim(), content: values.content.trim() };
    const nextErrors: FieldErrors = {};

    for (const { key, label, min, max } of postFields) {
      if (input[key].length < min) nextErrors[key] = `${label} needs at least ${min} characters.`;
      else if (input[key].length > max) nextErrors[key] = `${label} can contain up to ${max.toLocaleString()} characters.`;
    }

    setErrors(nextErrors);
    const firstInvalid = postFields.find(({ key }) => nextErrors[key]);
    if (firstInvalid) {
      const field = form.current?.elements.namedItem(firstInvalid.key);
      if (field instanceof HTMLElement) field.focus();
      return;
    }

    setEditedFields({});
    save(input);
  }

  return (
    <form className="panel editor" ref={form} onSubmit={handleSubmit} noValidate>
      <div className="editor-toolbar">
        <h2>Post details</h2>
        <button className="button button-secondary" type="button" onClick={() => preview.current?.showModal()}>
          <Eye size={17} aria-hidden="true" /> Preview
        </button>
      </div>
      <fieldset disabled={pending} className="editor-fields">
        {postFields.map(({ key, label, max, placeholder }) => {
          const fieldError = errors[key] || (!editedFields[key] ? serverErrors?.[key]?.[0] : undefined);
          const common = {
            id: key,
            name: key,
            required: true,
            value: values[key],
            maxLength: max,
            placeholder,
            "aria-invalid": Boolean(fieldError),
            "aria-describedby": [fieldError && `${key}-error`, key === "content" && "content-length"].filter(Boolean).join(" ") || undefined,
            onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
              const value = event.currentTarget.value;
              change({ ...values, [key]: value });
              setErrors((previous) => ({ ...previous, [key]: undefined }));
              setEditedFields((previous) => ({ ...previous, [key]: true }));
            },
          };

          return (
            <div className={`field field-${key}`} key={key}>
              <label htmlFor={key}>{label}</label>
              {key === "content" ? <textarea rows={11} {...common} /> : <input type="text" {...common} />}
              {fieldError && <span className="field-error" id={`${key}-error`}>{fieldError}</span>}
              {key === "content" && <span className="field-note" id="content-length">{values.content.length.toLocaleString()} / 20,000 characters</span>}
            </div>
          );
        })}

        {error != null && <p className="error-banner" role="alert">{errorMessage(error)}</p>}
      </fieldset>

      <div className="editor-actions">
        {dirty && <span className="draft-status">Unsaved changes</span>}
        {pending ? <span className="button button-secondary disabled" aria-disabled="true">Cancel</span> : <Link className="button button-secondary" to={cancelTo} state={cancelState}>Cancel</Link>}
        <button className="button button-primary" type="submit" disabled={pending || saveBlocked}>
          {pending && <LoaderCircle className="spin" aria-hidden="true" size={16} />}
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>

      <dialog ref={preview} className="action-dialog preview-dialog" aria-labelledby="preview-title">
        <div className="preview-toolbar">
          <h2 id="preview-title">Draft preview</h2>
          <button className="button button-secondary" type="button" autoFocus onClick={() => preview.current?.close()}>Close preview</button>
        </div>
        <article className="preview-post">
          <h3>{values.title.trim() || "Untitled post"}</h3>
          {values.author.trim() && <p className="preview-author">By {values.author.trim()}</p>}
          <div className="article-body">{values.content.trim() || "Your post content will appear here."}</div>
        </article>
      </dialog>
    </form>
  );
}
