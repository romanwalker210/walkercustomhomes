import ProjectsList from '../../components/features/ProjectsList';

export default function AdminActiveProjects() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Active Projects</h1>
        <p className="text-sm text-gray-500 mt-1">View and manage all construction projects</p>
      </div>
      <ProjectsList detailBasePath="/admin/projects" />
    </div>
  );
}
