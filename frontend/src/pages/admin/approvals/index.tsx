import { GetServerSideProps } from 'next';

export default function ApprovalsIndex() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async () => {
  return {
    redirect: {
      destination: '/admin/approvals/approval-group',
      permanent: false,
    },
  };
};
