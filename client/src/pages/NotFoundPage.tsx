import { Link } from 'react-router';
import { Button } from '@/components/ui/button';

export function NotFoundPage({ message = 'This page does not exist.' }: { message?: string }) {
  return (
    <div className="py-16 text-center">
      <title>Not found · PaperTrail</title>
      <h1 className="text-2xl font-semibold tracking-tight">Not found</h1>
      <p className="mt-1 mb-6 break-words text-muted-foreground">{message}</p>
      <Button asChild>
        <Link to="/">See all orders</Link>
      </Button>
    </div>
  );
}
