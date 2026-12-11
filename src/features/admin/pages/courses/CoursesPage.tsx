import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import AddRounded from "@mui/icons-material/AddRounded";
import { useCourses } from "../../hooks/useCourseQueries";
import CatalogTab from "../../components/courses/CatalogTab";
import CourseForm from "../../components/courses/CourseForm";
import BatchCurriculumTab from "../../components/courses/BatchCurriculumTab";
import CourseAllocationTab from "../../components/courses/CourseAllocationTab";
import CourseEnrollmentsTab from "../../components/courses/CourseEnrollmentsTab";
import ResultsTab from "../../components/courses/results/ResultsTab";

type MainTab =
  | "catalog"
  | "curriculum"
  | "allocations"
  | "enrollments"
  | "results";

type CourseDialogState = {
  mode: "create" | "edit" | "view";
  courseId?: string;
} | null;

const TABS: ReadonlyArray<readonly [MainTab, string]> = [
  ["catalog", "Catalog"],
  ["curriculum", "Batch Curriculum"],
  ["allocations", "Course Allocation"],
  ["enrollments", "Course Enrollments"],
  ["results", "Results"],
];

const DEFAULT_TAB: MainTab = "catalog";

const isMainTab = (value: string | null): value is MainTab =>
  value !== null && TABS.some(([key]) => key === value);

export default function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const mainTab: MainTab = isMainTab(rawTab) ? rawTab : DEFAULT_TAB;

  const setMainTab = (tab: MainTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === DEFAULT_TAB) next.delete("tab");
    else next.set("tab", tab);
    setSearchParams(next);
  };

  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);

  const [courseDialog, setCourseDialog] = useState<CourseDialogState>(null);

  const list = useCourses({
    page,
    search: search || undefined,
  });

  const applySearch = () => {
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Course Management</h1>
          <div className="today">
            Operate the centralized catalog, batch curricula, faculty
            allocations, course enrollments, and results.
          </div>
        </div>
        {mainTab === "catalog" && (
          <button
            type="button"
            className="btn"
            onClick={() => setCourseDialog({ mode: "create" })}
          >
            <AddRounded sx={{ fontSize: 18 }} />
            New Course
          </button>
        )}
      </div>

      <div className="card">
        <nav className="acad-nav-tabs" role="tablist" aria-label="Course management sections">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={mainTab === key}
              className={`acad-nav-tab${mainTab === key ? " acad-nav-tab--active" : ""}`}
              onClick={() => setMainTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>

        {mainTab === "catalog" && (
          <CatalogTab
            searchInput={searchInput}
            setSearchInput={setSearchInput}
            onSearch={applySearch}
            page={page}
            setPage={setPage}
            data={list.data}
            isLoading={list.isLoading}
            isError={list.isError}
            error={list.error}
            refetch={list.refetch}
            onView={(id) => setCourseDialog({ mode: "view", courseId: id })}
            onEdit={(id) => setCourseDialog({ mode: "edit", courseId: id })}
          />
        )}

        {mainTab === "curriculum" && <BatchCurriculumTab />}
        {mainTab === "allocations" && <CourseAllocationTab />}
        {mainTab === "enrollments" && <CourseEnrollmentsTab />}
        {mainTab === "results" && <ResultsTab />}
      </div>

      {courseDialog && (
        <CourseForm
          key={`${courseDialog.mode}:${courseDialog.courseId ?? "new"}`}
          mode={courseDialog.mode}
          courseId={courseDialog.courseId}
          onClose={() => setCourseDialog(null)}
        />
      )}
    </>
  );
}