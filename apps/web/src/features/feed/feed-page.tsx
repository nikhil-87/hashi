import { useFeed } from '@/lib/queries';
import { FeedCard } from './feed-card';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function FeedPage() {
  const { data: feed, isLoading } = useFeed();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Network Intelligence Feed</h1>
        <p className="text-sm text-muted">
          Actionable networking intelligence, updated from your live network.
        </p>
      </div>

      {isLoading ? (
        <FeedSkeleton />
      ) : feed && feed.length > 0 ? (
        <div className="space-y-3">
          {feed.map((item, i) => (
            <FeedCard key={item.id} item={item} index={i} />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-muted">
              No intelligence yet. Import connections and add a referral target
              to populate your feed.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((i) => (
        <Card key={i}>
          <CardHeader className="flex flex-row gap-3 space-y-0">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </CardHeader>
          <CardContent>
            <Skeleton className="h-8 w-32" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
