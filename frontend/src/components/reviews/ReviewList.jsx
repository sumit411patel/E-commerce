/**
 * @file ReviewList.jsx
 * @description Product Reviews section component with Star Rating breakdown, Verified Purchase badge, Add Review form, and Helpful upvotes.
 */

import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import reviewService from "../../services/reviewService";
import { toast } from "react-hot-toast";
import {
  FiStar,
  FiThumbsUp,
  FiCheckCircle,
  FiTrash2,
  FiMessageSquare,
  FiSend
} from "react-icons/fi";

const ReviewList = ({ productId, averageRating = 0, reviewCount = 0 }) => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const res = await reviewService.getProductReviews(productId);
      setReviews(res.data.reviews);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (productId) {
      loadReviews();
    }
  }, [productId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim() || comment.trim().length < 10) {
      toast.error("Comment must be at least 10 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      await reviewService.createReview({
        productId,
        rating,
        title: title.trim(),
        comment: comment.trim(),
      });
      toast.success("Review posted successfully!");
      setTitle("");
      setComment("");
      setShowForm(false);
      loadReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to post review.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async (reviewId) => {
    if (!isAuthenticated) {
      toast.error("Please log in to vote.");
      return;
    }
    try {
      const res = await reviewService.upvoteReview(reviewId);
      setReviews((prev) =>
        prev.map((r) => (r._id === reviewId ? { ...r, helpfulVotes: res.data.review.helpfulVotes } : r))
      );
      toast.success("Thank you for your feedback!");
    } catch {
      toast.error("Failed to record vote.");
    }
  };

  const handleDelete = async (reviewId) => {
    try {
      await reviewService.deleteReview(reviewId);
      toast.success("Review deleted.");
      loadReviews();
    } catch {
      toast.error("Failed to delete review.");
    }
  };

  const userHasReviewed = isAuthenticated && reviews.some((r) => r.user?._id === user?._id);

  return (
    <div className="space-y-8 fade-in">
      
      {/* Top Rating Summary Card */}
      <div className="bg-slate-50 p-6 sm:p-8 rounded-3xl border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-6">
        
        {/* Rating Big Number */}
        <div className="text-center sm:text-left flex items-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-white border border-slate-200 flex flex-col items-center justify-center shadow-sm">
            <span className="font-heading font-black text-3xl text-slate-900 leading-none">
              {averageRating.toFixed(1)}
            </span>
            <div className="flex text-amber-400 text-xs mt-1">
              <FiStar className="fill-amber-400" />
            </div>
          </div>
          <div>
            <h3 className="font-heading font-extrabold text-lg text-slate-900">Customer Reviews</h3>
            <p className="text-xs text-slate-500 mt-0.5">Based on {reviewCount} verified ratings</p>
          </div>
        </div>

        {/* Add Review Trigger / Already Reviewed Status */}
        {isAuthenticated && user?.role === "customer" && (
          userHasReviewed ? (
            <div className="px-4 py-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2">
              <FiCheckCircle className="text-emerald-600 text-sm" /> Review is already given to this product by you.
            </div>
          ) : (
            <button
              onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-2xl shadow-lg shadow-indigo-200 transition-all cursor-pointer"
            >
              <FiMessageSquare /> {showForm ? "Cancel Review" : "Write a Review"}
            </button>
          )
        )}
      </div>

      {/* Write Review Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-3xl border border-indigo-100 shadow-md space-y-4 fade-in">
          <h4 className="font-heading font-extrabold text-base text-slate-900">Write Your Product Review</h4>

          {/* Interactive Star Picker */}
          <div>
            <label className="form-label">Select Your Rating *</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 text-2xl transition-transform hover:scale-125 focus:outline-none cursor-pointer"
                >
                  <FiStar
                    className={`${
                      (hoverRating || rating) >= star
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-300"
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs font-bold text-slate-700 ml-2">{rating} / 5 Stars</span>
            </div>
          </div>

          <div>
            <label className="form-label">Review Headline / Summary (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Excellent build quality and fast delivery!"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="form-input text-xs"
            />
          </div>

          <div>
            <label className="form-label">Detailed Review (Min 10 characters) *</label>
            <textarea
              rows="3"
              placeholder="Share details about performance, durability, packaging, and value for money..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="form-input text-xs"
              required
            ></textarea>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50"
            >
              <FiSend /> {submitting ? "Posting..." : "Submit Review"}
            </button>
          </div>
        </form>
      )}

      {/* Reviews Cards List */}
      {loading ? (
        <div className="p-8 text-center">
          <div className="spinner mx-auto mb-2"></div>
          <p className="text-slate-400 text-xs font-medium">Loading reviews...</p>
        </div>
      ) : reviews.length === 0 ? (
        <div className="p-8 text-center bg-white rounded-3xl border border-slate-100 text-slate-400 text-xs font-medium">
          No reviews yet for this product. Be the first to leave a review!
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div key={rev._id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-3">
              
              {/* Top Row: User Avatar & Stars */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                    {rev.user?.firstName ? rev.user.firstName.charAt(0).toUpperCase() : "U"}
                  </div>
                  <div>
                    <h5 className="font-heading font-bold text-slate-900 text-sm">
                      {rev.user ? `${rev.user.firstName} ${rev.user.lastName}` : "Verified Buyer"}
                    </h5>
                    <div className="flex items-center gap-2 text-[11px]">
                      {rev.isVerifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-bold">
                          <FiCheckCircle /> Verified Purchase
                        </span>
                      )}
                      <span className="text-slate-400 font-medium">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Rating Stars */}
                <div className="flex items-center gap-1 text-amber-400">
                  {[...Array(rev.rating)].map((_, i) => (
                    <FiStar key={i} className="fill-amber-400 text-xs" />
                  ))}
                </div>
              </div>

              {/* Title & Comment */}
              {rev.title && <h6 className="font-heading font-bold text-slate-900 text-sm">{rev.title}</h6>}
              <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>

              {/* Upvote & Delete Actions */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  onClick={() => handleUpvote(rev._id)}
                  className="flex items-center gap-1.5 text-slate-500 hover:text-indigo-600 font-medium transition-colors cursor-pointer"
                >
                  <FiThumbsUp /> Helpful ({rev.helpfulVotes || 0})
                </button>

                {(user?.role === "admin" || user?._id === rev.user?._id) && (
                  <button
                    onClick={() => handleDelete(rev._id)}
                    className="flex items-center gap-1 text-slate-400 hover:text-rose-600 font-medium transition-colors"
                  >
                    <FiTrash2 /> Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewList;
