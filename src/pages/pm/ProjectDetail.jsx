import { useParams } from 'react-router-dom';
import ProjectDetailComponent from '../../components/features/ProjectDetail';

export default function PMProjectDetail() {
  const { id } = useParams();
  return (
    <ProjectDetailComponent
      recordId={id}
      canEdit={true}
      canDelete={false}
      backPath="/pm/projects"
    />
  );
}
