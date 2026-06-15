import { GetServerSideProps } from 'next';

export default function BudgetManagementIndex() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async () => {
  return {
    redirect: {
      destination: '/finance/budgets/budget-period',
      permanent: false,
    },
  };
};
