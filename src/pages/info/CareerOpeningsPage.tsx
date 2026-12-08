import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { careersPath } from "../../data/companyData";
import careerOpenings from "../../data/careerOpenings.json";
import { useScrollReveal, type RevealTarget } from "../../types/useScrollReveal";

type Job = { id: string; title: string; location: string; department?: string };
const jobs: Job[] = careerOpenings.jobs;
const departments = [...new Set(jobs.flatMap(({ department }) => department ? [department] : []))].sort();
const pageSize = 12;
const locationLabel = (location: string) => location.replace(/^(\d+) Locations$/, "위치 $1곳");
const locationCountries: Record<string, string> = {
    Singapore: "싱가포르", "Ho Chi Minh": "베트남", "Shah Alam": "말레이시아", France: "프랑스",
    "Tokyo, Japan": "일본", "Irvine, CA": "미국", "Bangsar South": "말레이시아", Turkey: "터키",
    Shenzhen: "중국", "Amsterdam - Netherlands": "네덜란드", Chengdu: "중국", "Remote, India": "인도",
    Taipei: "대만", Bangkok: "태국", "USA - Remote": "미국", "One Park Drive Building (Philippines)": "필리핀",
};
const locationGroup = (location: string) => locationCountries[location] ?? locationLabel(location);
const locationOptions = [...new Set(jobs.map((job) => locationGroup(job.location)))]
    .sort((a, b) => a.localeCompare(b, "ko"))
    .map((name) => {
        const matches = jobs.filter((job) => locationGroup(job.location) === name);
        return { name, count: matches.length, search: `${name} ${matches.map((job) => job.location).join(" ")}`.toLowerCase() };
    });

const departmentOptions = departments.map((name) => ({
    name, count: jobs.filter((job) => job.department === name).length, search: name.toLowerCase(),
}));

function JobFilter({ id, label, choices, selected, onApply }: {
    id: string;
    label: string;
    choices: typeof locationOptions;
    selected: string[];
    onApply: (values: string[]) => void;
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [draft, setDraft] = useState<string[]>([]);
    const container = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const search = useRef<HTMLInputElement>(null);
    const options = choices.filter((option) => option.search.includes(query.trim().toLowerCase()));

    useEffect(() => {
        if (!open) return;
        search.current?.focus();
        function dismiss(event: PointerEvent) {
            if (!container.current?.contains(event.target as Node)) setOpen(false);
        }
        document.addEventListener("pointerdown", dismiss);
        return () => document.removeEventListener("pointerdown", dismiss);
    }, [open]);

    function close() {
        setOpen(false);
        trigger.current?.focus();
    }

    return <div className="design-openings__location" ref={container} onKeyDown={(event) => {
        if (open && event.key === "Escape") { event.preventDefault(); close(); }
    }}>
        <label htmlFor={id}>{label}</label>
        <button id={id} type="button" ref={trigger} className="design-openings__location-toggle"
            aria-expanded={open} aria-controls={`${id}-panel`} onClick={() => {
                if (open) { close(); return; }
                setQuery("");
                setDraft(selected);
                setOpen(true);
            }}>
            {selected.length ? `선택한 ${label} ${selected.length}개` : `모든 ${label}`}
        </button>
        <div id={`${id}-panel`} className="design-openings__location-panel" hidden={!open}>
            <label>모든 {label} 검색
                <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <fieldset>
                <legend>{label}</legend>
                <div className="design-openings__location-options">
                    {options.map(({ name, count }) => <label key={name}>
                        <input type="checkbox" checked={draft.includes(name)} onChange={(event) => {
                            const checked = event.target.checked;
                            setDraft((current) => checked ? [...current, name] : current.filter((item) => item !== name));
                        }} />
                        {name} ({count})
                    </label>)}
                    {options.length === 0 && <p>검색 결과가 없습니다.</p>}
                </div>
            </fieldset>
            <div className="design-openings__location-actions">
                <button type="button" onClick={() => { setDraft([]); setQuery(""); }}>지우기</button>
                <button type="button" onClick={() => { onApply(draft); close(); }}>채용 정보 보기</button>
            </div>
        </div>
    </div>;
}

// 채용 공고 스크롤 등장 대상 (공고는 하나씩 · 검색 · 페이지를 바꾼 뒤 새로 그려진 공고는 바로 보임)
const openingsReveal: readonly RevealTarget[] = [
    { target: ".design-openings__heading > *" },
    { target: ".design-openings__filters" },
    { target: ".design-openings__list-title" },
    { target: ".design-openings__count" },
    { target: ".design-openings__list", items: ":scope > li" },
    { target: ".design-openings__aside" },
];

export function CareerOpeningsPage() {
    const [keyword, setKeyword] = useState("");
    const [locations, setLocations] = useState<string[]>([]);
    const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
    const [page, setPage] = useState(1);
    const tokens = keyword.trim().toLowerCase().split(/\s+/);
    const results = jobs.filter((job) => {
        const text = `${job.title} ${job.location} ${job.department ?? ""} ${job.id}`.toLowerCase();
        return (!locations.length || locations.includes(locationGroup(job.location))) && (!selectedDepartments.length || selectedDepartments.includes(job.department ?? ""))
            && tokens.every((token) => text.includes(token));
    });
    const pageCount = Math.ceil(results.length / pageSize);
    const visibleJobs = results.slice((page - 1) * pageSize, page * pageSize);
    const hasFilters = Boolean(keyword || locations.length || selectedDepartments.length);

    function resetFilters() {
        setKeyword("");
        setLocations([]);
        setSelectedDepartments([]);
        setPage(1);
    }

    const pageRoot = useRef<HTMLDivElement>(null);
    useScrollReveal(pageRoot, openingsReveal);
    return <div className="design-page design-openings" ref={pageRoot}>
        <div className="design-openings__hero">
            <div className="design-container">
                <header className="design-openings__heading">
                    <h1>채용 공고</h1>
                    <p>Razer와 함께 게이밍의 미래를 만들어 갈 포지션을 찾아보세요.</p>
                </header>
                <div className="design-openings__filters" role="group" aria-label="채용 공고 검색">
                    <label className="design-openings__search">공고 검색
                        <input type="search" value={keyword} placeholder="직무명 또는 공고 번호"
                            onChange={(event) => { setKeyword(event.target.value); setPage(1); }} />
                    </label>
                    <JobFilter id="career-location" label="위치" choices={locationOptions} selected={locations}
                        onApply={(value) => { setLocations(value); setPage(1); }} />
                    <JobFilter id="career-department" label="직무 분야" choices={departmentOptions} selected={selectedDepartments}
                        onApply={(value) => { setSelectedDepartments(value); setPage(1); }} />
                    <button type="button" className="design-openings__reset" disabled={!hasFilters} onClick={resetFilters}>초기화</button>
                </div>
            </div>
        </div>
        <div className="design-container design-openings__content">
            <section aria-labelledby="openings-heading">
                <h2 id="openings-heading" className="design-openings__list-title">전체 공고</h2>
                <p className="design-openings__count" role="status">공고 <strong>{results.length}건</strong> · {careerOpenings.capturedOn} 기준</p>
                {visibleJobs.length ? <ul className="design-openings__list">
                    {visibleJobs.map((job) => <li key={job.id}>
                        <div>
                            <h3>{job.title}</h3>
                            <p>{locationLabel(job.location)}{job.department && ` · ${job.department}`}</p>
                        </div>
                        <span>{job.id}</span>
                    </li>)}
                </ul> : <p className="design-company__empty">검색 조건에 맞는 채용 공고가 없습니다.</p>}
                {pageCount > 1 && <div role="navigation" className="design-openings__paging" aria-label="채용 공고 페이지">
                    <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>이전</button>
                    <span aria-live="polite">{page} / {pageCount}</span>
                    <button type="button" disabled={page === pageCount} onClick={() => setPage(page + 1)}>다음</button>
                </div>}
            </section>
            <aside className="design-openings__aside">
                <h2>Razer 채용 소개</h2>
                <p>회사 소개와 글로벌 오피스를 둘러보세요.</p>
                <Link to={careersPath}>채용 소개 보기 <span aria-hidden="true">→</span></Link>
            </aside>
        </div>
    </div>;
}
