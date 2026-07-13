import { useTranslation } from 'react-i18next';
import { PageWrapper, SectionHeader } from '../components/ui';
import NearbyHospitals from '../components/ui/NearbyHospitals';

export default function HospitalDiscovery() {
  const { t } = useTranslation();

  return (
    <PageWrapper>
      <SectionHeader title={t('hospitals.title')} subtitle={t('hospitals.subtitle')} />
      <NearbyHospitals />
    </PageWrapper>
  );
}
