import { useEffect, useRef, useState } from "react";

type Props = {
  /** Called (debounced) with the trimmed text whenever the user types. */
  onSearch: (value: string) => void;
  placeholder?: string;
  delay?: number;
  ariaLabel?: string;
  initialValue?: string;
};

/**
 * Reusable search bar. Used for the enrolled-students list and the
 * "Add Student" picker.
 */
export default function SearchBar({
  onSearch,
  placeholder = "Search name or registration number…",
  delay = 350,
  ariaLabel = "Search",
  initialValue = "",
}: Props) {
  const [value, setValue] = useState(initialValue);
  const onSearchRef = useRef(onSearch);
  const first = useRef(true);

  useEffect(() => {
    onSearchRef.current = onSearch;
  });

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => onSearchRef.current(value.trim()), delay);
    return () => clearTimeout(t);
  }, [value, delay]);

  return (
    <input
      type="search"
      className="field-control"
      value={value}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onChange={(e) => setValue(e.target.value)}
      style={{ width: "100%" }}
    />
  );
}