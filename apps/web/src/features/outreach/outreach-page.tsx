import { MessageSquare } from 'lucide-react';
import { useDiscovery } from '@/lib/queries';
import { Card, CardContent } from '@/components/ui/card';
import { ReferralsPage } from '@/features/referrals/referrals-page';

/**
 * Messages reuses the referral discovery + package generator, which is where
 * outreach is crafted. Kept thin so outreach lives in one place.
 */
export function OutreachPage() {
  const { data } = useDiscovery();

  if (data && data.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted">
          <MessageSquare className="mx-auto h-8 w-8 text-muted-2 mb-2" />
          No conversations yet. Add a referral target to craft outreach.
        </CardContent>
      </Card>
    );
  }
  return <ReferralsPage />;
}
