import { useParams } from 'react-router-dom';
import ProjectDetailComponent from '../../components/features/ProjectDetail';

export default function AdminProjectDetail() {
  const { id } = useParams();
  return (
    <ProjectDetailComponent
      recordId={id}
      canEdit={true}
      canDelete={true}
      backPath="/admin/projects"
    />
  );
}
