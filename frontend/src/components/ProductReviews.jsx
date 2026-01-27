import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  Star, 
  ThumbsUp, 
  CheckCircle,
  Loader2,
  MessageSquare,
  User
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const StarRating = ({ rating, onRatingChange, interactive = false, size = 'md' }) => {
  const [hoverRating, setHoverRating] = useState(0);
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={!interactive}
          onClick={() => interactive && onRatingChange?.(star)}
          onMouseEnter={() => interactive && setHoverRating(star)}
          onMouseLeave={() => interactive && setHoverRating(0)}
          className={`${interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default'} transition-transform`}
        >
          <Star
            className={`${sizeClasses[size]} ${
              star <= (hoverRating || rating)
                ? 'text-yellow-400 fill-yellow-400'
                : 'text-gray-300'
            }`}
          />
        </button>
      ))}
    </div>
  );
};

const ReviewCard = ({ review, onMarkHelpful }) => {
  const [marking, setMarking] = useState(false);

  const handleHelpful = async () => {
    setMarking(true);
    await onMarkHelpful(review.id);
    setMarking(false);
  };

  return (
    <div className="border-b border-border py-4 last:border-0" data-testid={`review-${review.id}`}>
      <div className="flex items-start gap-4">
        {/* Reviewer Avatar */}
        <div className="flex-shrink-0">
          {review.reviewer_image ? (
            <img
              src={review.reviewer_image}
              alt={review.reviewer_name}
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
          )}
        </div>

        {/* Review Content */}
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-foreground">{review.reviewer_name}</span>
            {review.verified_purchase && (
              <Badge variant="secondary" className="text-xs">
                <CheckCircle className="w-3 h-3 mr-1" />
                Verified Purchase
              </Badge>
            )}
          </div>
          
          {review.reviewer_business && (
            <p className="text-xs text-muted-foreground">{review.reviewer_business}</p>
          )}

          <div className="flex items-center gap-2 mt-1">
            <StarRating rating={review.rating} size="sm" />
            <span className="text-sm font-medium">{review.title}</span>
          </div>

          <p className="text-sm text-muted-foreground mt-2">{review.comment}</p>

          <div className="flex items-center gap-4 mt-3 text-sm">
            <span className="text-xs text-muted-foreground">
              {new Date(review.created_at).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              })}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleHelpful}
              disabled={marking}
              className="text-muted-foreground hover:text-primary"
            >
              {marking ? (
                <Loader2 className="w-4 h-4 animate-spin mr-1" />
              ) : (
                <ThumbsUp className="w-4 h-4 mr-1" />
              )}
              Helpful ({review.helpful_count})
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ProductReviews = ({ productId, token, canReview = true }) => {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ total_reviews: 0, average_rating: 0, rating_distribution: {} });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newReview, setNewReview] = useState({ rating: 5, title: '', comment: '' });

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/api/products/${productId}/reviews`);
      setReviews(response.data.reviews);
      setStats({
        total_reviews: response.data.total_reviews,
        average_rating: response.data.average_rating,
        rating_distribution: response.data.rating_distribution
      });
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    
    if (!newReview.title.trim() || !newReview.comment.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      setSubmitting(true);
      await axios.post(
        `${API_URL}/api/products/${productId}/reviews`,
        { ...newReview, product_id: productId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Review submitted successfully!');
      setShowForm(false);
      setNewReview({ rating: 5, title: '', comment: '' });
      fetchReviews();
    } catch (error) {
      const message = error.response?.data?.detail || 'Failed to submit review';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkHelpful = async (reviewId) => {
    try {
      await axios.post(
        `${API_URL}/api/reviews/${reviewId}/helpful`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReviews(prev => prev.map(r => 
        r.id === reviewId ? { ...r, helpful_count: r.helpful_count + 1 } : r
      ));
    } catch (error) {
      toast.error('Failed to mark as helpful');
    }
  };

  if (loading) {
    return (
      <Card data-testid="reviews-loading">
        <CardContent className="py-12">
          <div className="flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="product-reviews">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            Customer Reviews
          </CardTitle>
          {canReview && token && !showForm && (
            <Button onClick={() => setShowForm(true)} data-testid="write-review-btn">
              Write a Review
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Rating Summary */}
        <div className="flex flex-col md:flex-row gap-6 p-4 bg-muted/30 rounded-xl">
          <div className="text-center md:text-left">
            <div className="text-4xl font-bold text-foreground">{stats.average_rating}</div>
            <StarRating rating={Math.round(stats.average_rating)} size="md" />
            <p className="text-sm text-muted-foreground mt-1">
              Based on {stats.total_reviews} reviews
            </p>
          </div>
          
          <div className="flex-1 space-y-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats.rating_distribution[star] || 0;
              const percentage = stats.total_reviews > 0 ? (count / stats.total_reviews) * 100 : 0;
              
              return (
                <div key={star} className="flex items-center gap-2">
                  <span className="w-8 text-sm text-muted-foreground">{star}★</span>
                  <Progress value={percentage} className="flex-1 h-2" />
                  <span className="w-8 text-sm text-muted-foreground">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Review Form */}
        {showForm && (
          <form onSubmit={handleSubmitReview} className="p-4 border rounded-xl space-y-4" data-testid="review-form">
            <div className="space-y-2">
              <Label>Your Rating</Label>
              <StarRating
                rating={newReview.rating}
                onRatingChange={(rating) => setNewReview(prev => ({ ...prev, rating }))}
                interactive
                size="lg"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="review-title">Review Title</Label>
              <Input
                id="review-title"
                placeholder="Summarize your experience"
                value={newReview.title}
                onChange={(e) => setNewReview(prev => ({ ...prev, title: e.target.value }))}
                maxLength={100}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="review-comment">Your Review</Label>
              <Textarea
                id="review-comment"
                placeholder="Share your experience with this product..."
                value={newReview.comment}
                onChange={(e) => setNewReview(prev => ({ ...prev, comment: e.target.value }))}
                rows={4}
                maxLength={1000}
              />
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={submitting} data-testid="submit-review-btn">
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  'Submit Review'
                )}
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        )}

        {/* Reviews List */}
        {reviews.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No reviews yet</p>
            <p className="text-sm mt-2">Be the first to review this product!</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {reviews.map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                onMarkHelpful={handleMarkHelpful}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ProductReviews;
