import { GetServerSideProps } from 'next';

export default function MasterDataIndex() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async () => {
  return {
    redirect: {
      destination: '/admin/master-data/department',
      permanent: false,
    },
  };
};
