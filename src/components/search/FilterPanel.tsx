import { useEffect, useRef, useState } from "react";
import { Collapse } from "../common/Collapse";
import type { FilterGroup, SelectedFilters } from "../../data/searchData";

interface FilterPanelProps {
    isOpen: boolean;
    groups: FilterGroup[];
    onClear: () => void;
    selected: SelectedFilters;
    onToggle: (groupId: string, optionId: string) => void;
    onClose: () => void;
}

// 모든 필터 (왼쪽 슬라이드 창)
export const FilterPanel = ({ isOpen, groups, selected, onToggle, onClose, onClear }: FilterPanelProps) => {
    const closeButton = useRef<HTMLButtonElement>(null);
    // 펼친 그룹 (처음엔 모두 접힘)
    const [opened, setOpened] = useState<string[]>([]);
    const toggleGroup = (id: string) => setOpened((list) => (list.includes(id) ? list.filter((g) => g !== id) : [...list, id]));
    // ESC 로 닫기 · 열려 있는 동안 뒤 화면 스크롤 막기
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKeyDown);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        closeButton.current?.focus();
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = overflow;
        };
    }, [isOpen, onClose]);

    return (
        <div className={`filter-panel ${isOpen ? "is-open" : ""}`} aria-hidden={!isOpen} inert={!isOpen}>
            <div className="filter-panel__dim" onClick={onClose} />

            <aside className="filter-panel__sheet" role="dialog" aria-modal="true" aria-label="필터">
                <div className="filter-panel__head">
                    <h2 className="filter-panel__title">필터</h2>
                    <button ref={closeButton} type="button" className="filter-panel__close" aria-label="필터 닫기" onClick={onClose}>
                        <img src="/icons/close.svg" alt="" />
                    </button>
                </div>

                {groups.map((group) => {
                    const open = opened.includes(group.id);
                    return (
                    <section key={group.id} className="filter-panel__group">
                        {/* 제목 줄 전체를 누르면 접고 펴기 (오른쪽 ∨ · 펼치면 ∧) */}
                        <h3 className="filter-panel__group-title">
                            <button type="button" className="filter-panel__group-toggle" aria-expanded={open}
                                aria-controls={`filter-group-${group.id}`} onClick={() => toggleGroup(group.id)}>
                                {group.title}
                                <img src="/icons/ui/chevron-down.svg" alt="" className="filter-panel__chevron" />
                            </button>
                        </h3>
                        <Collapse open={open} id={`filter-group-${group.id}`}>
                        <ul className="filter-panel__chips">
                            {group.options.map((option) => {
                                const isSelected = selected[group.id]?.includes(option.id) ?? false;
                                return (
                                    <li key={option.id}>
                                        <button
                                            type="button"
                                            className={`filter-panel__chip ${isSelected ? "is-selected" : ""}`}
                                            aria-pressed={isSelected}
                                            onClick={() => onToggle(group.id, option.id)}
                                        >
                                            {option.label}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                        </Collapse>
                    </section>
                    );
                })}

                {/* 선택 초기화 (시안의 필터 목록 아래) */}
                <div className="filter-panel__foot">
                    <button type="button" className="filter-panel__reset" onClick={onClear}>선택 초기화</button>
                </div>
            </aside>
        </div>
    );
};


