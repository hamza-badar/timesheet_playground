import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import type { LineSnapshot, TicketSuggestion } from "../lib/sheetFeed";

interface TicketFieldInputProps {
  mode: "jira" | "task";
  label?: string;
  value: string;
  onChange: (value: string) => void;
  onApplySnapshot: (snapshot: LineSnapshot) => void;
  onBlurExact?: (value: string) => void;
  suggestions: TicketSuggestion[];
  placeholder?: string;
  inputClassName?: string;
  labelClassName?: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}

export default function TicketFieldInput({
  mode,
  label,
  value,
  onChange,
  onApplySnapshot,
  onBlurExact,
  suggestions,
  placeholder,
  inputClassName = "field-input",
  labelClassName = "field-label",
  inputRef,
  onKeyDown,
}: TicketFieldInputProps) {
  const listId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  const showList = open && value.trim().length > 0 && suggestions.length > 0;

  useEffect(() => {
    setActiveIdx(0);
  }, [value, suggestions]);

  const applySuggestion = (item: TicketSuggestion) => {
    const snapshot: LineSnapshot = {
      jiraId: item.jiraId,
      task: item.task,
      effort: item.effort,
      status: item.status,
      sprint: item.sprint,
    };
    onApplySnapshot(snapshot);
    onChange(mode === "jira" ? item.jiraId : item.task);
    setOpen(false);
  };

  const handleBlur = () => {
    window.setTimeout(() => {
      if (wrapRef.current?.contains(document.activeElement)) return;
      setOpen(false);
      onBlurExact?.(value);
    }, 120);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (showList) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) => Math.max(i - 1, 0));
        return;
      }
      if (e.key === "Enter" && suggestions[activeIdx]) {
        e.preventDefault();
        applySuggestion(suggestions[activeIdx]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
    }
    onKeyDown?.(e);
  };

  return (
    <div ref={wrapRef} className="relative">
      {label ? <label className={labelClassName}>{label}</label> : null}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={inputClassName}
        role="combobox"
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-autocomplete="list"
        autoComplete="off"
      />
      {showList ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 z-40 mt-1 max-h-52 overflow-y-auto rounded-xl border border-line bg-surface-2 shadow-lg py-1"
        >
          {suggestions.map((item, index) => {
            const primary = mode === "jira" ? item.jiraId || "(no Jira)" : item.task || "(no task)";
            const secondary =
              mode === "jira"
                ? item.task || "—"
                : item.jiraId
                  ? `${item.jiraId} · ${item.effort}h`
                  : `${item.effort}h`;
            return (
              <li key={item.key} role="option" aria-selected={index === activeIdx}>
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applySuggestion(item)}
                  className={`w-full px-3 py-2 text-left text-sm transition-colors ${
                    index === activeIdx
                      ? "bg-accent-soft text-ink"
                      : "text-ink-soft hover:bg-surface-3"
                  }`}
                >
                  <div className="font-medium truncate">{primary}</div>
                  <div className="text-xs text-muted truncate">{secondary}</div>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}