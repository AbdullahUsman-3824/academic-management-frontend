import {
  FacultyLayout,
  DashboardPage,
  ProfilePage,
  MyCoursesPage,
  CourseDetailPage,
  AssessmentsListPage,
  MarksEntryPage,
  AnnouncementsPage,
  FacultyErrorPage,
} from './index'

export const facultyRoutes = {
  root: '/',
  layout: FacultyLayout,
  errorElement: <FacultyErrorPage />,
  children: [
    { index: true, element: <DashboardPage /> },
    { path: 'profile', element: <ProfilePage /> },
    { path: 'announcements', element: <AnnouncementsPage /> },
    { path: 'courses', element: <MyCoursesPage /> },
    { path: 'courses/:allocationId', element: <CourseDetailPage /> },
    { path: 'assessments', element: <AssessmentsListPage /> },
    { path: 'assessments/:assessmentId/marks', element: <MarksEntryPage /> },
  ],
}
