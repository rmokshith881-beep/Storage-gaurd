"use client";

import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { FaStar, FaStarHalfAlt, FaRegStar } from 'react-icons/fa';

const PerformanceAnalysis = () => {
  // Sample data for charts
  const performanceData = [
    { name: 'Jan', sales: 4000, revenue: 2400, users: 2400 },
    { name: 'Feb', sales: 3000, revenue: 1398, users: 2210 },
    { name: 'Mar', sales: 2000, revenue: 9800, users: 2290 },
    { name: 'Apr', sales: 2780, revenue: 3908, users: 2000 },
    { name: 'May', sales: 1890, revenue: 4800, users: 2181 },
    { name: 'Jun', sales: 2390, revenue: 3800, users: 2500 },
  ];

  // Reviews state - will be fetched from backend
  const [reviews, setReviews] = useState<any[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [vendorId, setVendorId] = useState<string | null>(null);

  const [replyText, setReplyText] = useState('');
  const [editingReplyId, setEditingReplyId] = useState<number | null>(null);

  // Fetch reviews from backend on component mount
  useEffect(() => {
    // Get user data from localStorage
    let storedUserId: string | null = null;
    let storedVendorId: string | null = null;
    
    try {
      // Try to get user object from localStorage
      const userDataStr = sessionStorage.getItem('user') || sessionStorage.getItem('userData');
      if (userDataStr) {
        const userData = JSON.parse(userDataStr);
        storedUserId = userData.id;
        console.log('Loaded user_id from localStorage:', storedUserId);
      }
    } catch (error) {
      console.error('Error parsing user data from localStorage:', error);
    }
    
    if (storedUserId) {
      setUserId(storedUserId);
    }
    if (storedVendorId) {
      setVendorId(storedVendorId);
    }

    const fetchReviews = async () => {
      if (!storedUserId) {
        console.error('No user_id found in localStorage. Please log in.');
        return;
      }

      try {
        const res = await fetch(`http://localhost:8000/vendor/performance/reviews/${storedUserId}`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' }
        });
        if (!res.ok) throw new Error('Failed to fetch reviews');
        const data = await res.json();
        // Add showReplyBox property for UI logic
        setReviews(data.map((r: any) => ({ ...r, showReplyBox: false })));
      } catch (err) {
        console.error('Error fetching reviews:', err);
        setReviews([]);
      }
    };
    fetchReviews();
  }, []);

  const handleReplySubmit = async (reviewId: number, customerId?: string) => {
    const review = reviews.find(r => r.id === reviewId);
    if (!review || !replyText.trim()) return;

    // Use customer_id from review data and user_id from state
    const customerIdToUse = review.customer_id || customerId;

    if (!customerIdToUse) {
      alert('Missing customer ID');
      return;
    }
    if (!userId) {
      alert('Missing user ID. Please ensure you are logged in.');
      return;
    }

    try {
      const res = await fetch(`http://localhost:8000/vendor/performance/reviews/${customerIdToUse}/${userId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reply: replyText })
      });

      if (!res.ok) throw new Error('Failed to submit reply');
      const updatedReview = await res.json();

      // Update local state with the response from backend
      setReviews(reviews.map(r =>
        r.id === reviewId ? { ...r, reply: updatedReview.reply, showReplyBox: false } : r
      ));
      setReplyText('');
      setEditingReplyId(null);
    } catch (err) {
      console.error('Error submitting reply:', err);
      alert('Failed to submit reply. Please try again.');
    }
  };

  const handleEditReply = (reviewId: number, currentReply: string) => {
    setEditingReplyId(reviewId);
    setReplyText(currentReply);
    setReviews(reviews.map(review => ({
      ...review,
      showReplyBox: review.id === reviewId
    })));
  };

  const toggleReplyBox = (reviewId: number) => {
    setEditingReplyId(null);
    setReplyText('');
    setReviews(reviews.map(review => ({
      ...review,
      showReplyBox: review.id === reviewId && !review.showReplyBox
    })));
  };

  // Calculate average rating
  const averageRating = reviews.reduce((acc, curr) => acc + curr.rating, 0) / reviews.length;

  // Star rating component
  const StarRating = ({ rating }: { rating: number }) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 1; i <= 5; i++) {
      if (i <= fullStars) {
        stars.push(<FaStar key={i} className="text-yellow-400" />);
      } else if (i === fullStars + 1 && hasHalfStar) {
        stars.push(<FaStarHalfAlt key={i} className="text-yellow-400" />);
      } else {
        stars.push(<FaRegStar key={i} className="text-yellow-400" />);
      }
    }

    return <div className="flex">{stars}</div>;
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Performance Dashboard</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-500 text-sm font-medium">Average Rating</h3>
          <div className="flex items-center mt-2">
            <StarRating rating={averageRating} />
            <span className="ml-2 text-2xl font-bold">{averageRating.toFixed(1)}/5</span>
          </div>
          <p className="text-sm text-gray-500 mt-1">Based on {reviews.length} reviews</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-500 text-sm font-medium">Total Sales</h3>
          <p className="text-2xl font-bold mt-2">$24,780</p>
          <p className="text-sm text-green-500 mt-1">+12% from last month</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-500 text-sm font-medium">Active Users</h3>
          <p className="text-2xl font-bold mt-2">1,248</p>
          <p className="text-sm text-green-500 mt-1">+8% from last month</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4">Sales & Revenue</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="sales" fill="#4F46E5" name="Sales ($)" />
                <Bar dataKey="revenue" fill="#10B981" name="Revenue ($)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4">User Growth</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="users" stroke="#F59E0B" name="Users" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-green-50 to-green-100">
          <h2 className="text-xl font-semibold text-gray-900">Customer Reviews</h2>
        </div>

        <div className="p-6 space-y-6">
          {reviews.map((review) => (
            <div key={review.id} className="border-b border-gray-100 pb-6 last:border-b-0 last:pb-0 hover:bg-green-50 p-4 rounded-lg transition-all duration-150">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-semibold text-gray-900">{review.user}</h4>
                  <div className="flex items-center mt-1 space-x-2">
                    <StarRating rating={review.rating} />
                    <span className="ml-2 text-sm text-gray-600 font-medium">{review.date}</span>
                  </div>
                </div>
                <button
                  onClick={() => toggleReplyBox(review.id)}
                  className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-green-600 to-green-500 rounded-lg hover:from-green-700 hover:to-green-600 transition-all shadow-md hover:shadow-lg"
                >
                  {review.reply ? 'Edit Reply' : 'Reply'}
                </button>
              </div>
              <p className="mt-3 text-gray-700">{review.comment}</p>

              {/* Reply Section */}
              {review.reply && (
                <div className="mt-3 pl-4 border-l-4 border-indigo-100">
                  <div className="flex justify-between items-start">
                    <span className="text-sm font-medium text-gray-700">Your Reply</span>
                  </div>
                  {!review.showReplyBox ? (
                    <p className="mt-1 text-sm text-gray-600">{review.reply}</p>
                  ) : (
                    <div className="mt-2">
                      <textarea
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        className="w-full p-2 border rounded-md text-sm"
                        rows={3}
                        placeholder="Write your reply here..."
                      />
                      <div className="flex justify-end space-x-2 mt-2">
                        <button
                          onClick={() => toggleReplyBox(review.id)}
                          className="px-4 py-1.5 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 transition-colors shadow-sm"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleReplySubmit(review.id, review.customer_id)}
                          className="px-4 py-1.5 bg-indigo-800 text-white text-sm font-medium rounded-md hover:bg-indigo-700 transition-colors shadow-sm"
                          disabled={!replyText.trim()}
                        >
                          {editingReplyId === review.id ? 'Update' : 'Send'} Reply
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Reply Input Box */}
              {review.showReplyBox && !review.reply && (
                <div className="mt-3 pl-4 border-l-4 border-indigo-100">
                  <h5 className="text-sm font-medium text-gray-700 mb-1">Write a Reply</h5>
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="w-full p-2 border rounded-md text-sm"
                    rows={3}
                    placeholder="Write your reply here..."
                  />
                  <div className="flex justify-end space-x-2 mt-2">
                    <button
                      onClick={() => toggleReplyBox(review.id)}
                      className="px-4 py-1.5 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 transition-colors shadow-sm"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleReplySubmit(review.id, review.customer_id)}
                      className="px-3 py-1 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700"
                      disabled={!replyText.trim()}
                    >
                      Send Reply
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PerformanceAnalysis;