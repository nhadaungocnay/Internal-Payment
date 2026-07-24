import { redirect } from 'next/navigation';

export default function AccountantRootPage() {
  // Redirect the root accountant module path directly to the workspace page
  redirect('/accountant/workspace');
}
