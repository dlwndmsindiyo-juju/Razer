import { useEffect, useRef, useState } from "react";

interface SortDropdownProps<T extends string> {
    value: T;
    options: readonly { id: T; label: string }[];
    buttonLabel?: string;
    onChange: (id: T) => void;
}

// 정렬 드롭다운
export function SortDropdown<T extends string>({ value, options, buttonLabel, onChange }: SortDropdownProps<T>) {
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    // 바깥 클릭하면 닫기
    useEffect(() => {
        if (!isOpen) return;
        const handleClick = (e: MouseEvent) => {
            if (!ref.current?.contains(e.target as Node)) setIsOpen(false);
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [isOpen]);

    const current = options.find((option) => option.id === value);

    return (
        <div className="sort-dropdown" ref={ref} onKeyDown={(event) => {
            if (event.key !== "Escape" || !isOpen) return;
            setIsOpen(false);
            ref.current?.querySelector("button")?.focus();
        }}>
            <button
                type="button"
                className="sort-dropdown__button"
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                onClick={() => setIsOpen((prev) => !prev)}
            >
                {buttonLabel ?? current?.label}
                <img src="/icons/down-arrow.svg" alt="" className={isOpen ? "is-open" : undefined} />
            </button>

            {isOpen && (
                <ul className="sort-dropdown__list" role="listbox">
                    {options.map((option) => (
                        <li key={option.id} role="presentation">
                            <button
                                type="button"
                                role="option"
                                aria-selected={option.id === value}
                                className={option.id === value ? "is-selected" : undefined}
                                onClick={() => {
                                    onChange(option.id);
                                    setIsOpen(false);
                                }}
                            >
                                {option.label}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
