const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

export function PostDate({ value }: { value: string }) {
  return <time dateTime={value}>{dateFormat.format(new Date(value))}</time>;
}

export function PostExcerpt({ content }: { content: string }) {
  const text = content.replace(/\s+/g, " ");
  return <span className="excerpt">{text.length > 200 ? `${text.slice(0, 197).trimEnd()}…` : text}</span>;
}

export function AuthorName({ name }: { name: string }) {
  const words = name.trim().split(/\s+/);
  const initials = words.slice(0, 2).map((word) => Array.from(word)[0]).join("").toLocaleUpperCase();
  return <span className="author-name"><span className="avatar" aria-hidden="true">{initials}</span><span>{name}</span></span>;
}
