import { useState, useEffect } from 'react';
import { MessageSquare, Search, Plus, Heart, MessageCircle, Eye, ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { useTranslation } from '../hooks/useTranslation';
import api from '../services/api';
import TranslatedText from '../components/common/TranslatedText';

export default function CommunityForum() {
  const { t, language } = useTranslation();
  const [posts, setPosts] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCrop, setSelectedCrop] = useState('');
  const [cropTags, setCropTags] = useState([]);
  const [stats, setStats] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    cropTag: '',
    authorName: '',
  });

  const [replyData, setReplyData] = useState({
    content: '',
    authorName: '',
  });

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedCrop) params.cropTag = selectedCrop;
      if (searchTerm) params.search = searchTerm;

      const { data } = await api.get('/forum/posts', { params });
      if (data.success) {
        setPosts(data.data);
        setError('');
      } else {
        setError(t('forum.fetch_error'));
      }
    } catch {
      setError(t('forum.server_error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const [tagsRes, statsRes] = await Promise.all([
        api.get('/forum/crop-tags'),
        api.get('/forum/stats'),
      ]);
      if (tagsRes.data.success) setCropTags(tagsRes.data.data);
      if (statsRes.data.success) setStats(statsRes.data.data);
    } catch (err) {
      console.error('Error fetching metadata', err);
    }
  };

  useEffect(() => {
    fetchMetadata();
    fetchPosts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCrop, searchTerm]);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/forum/posts', formData);
      if (data.success) {
        setPosts([data.data, ...posts]);
        setFormData({ title: '', description: '', cropTag: '', authorName: '' });
        setShowCreateForm(false);
        setError('');
        fetchMetadata();
      } else {
        setError(data.message || t('forum.create_error'));
      }
    } catch (err) {
      setError(err.response?.data?.message || t('forum.create_error'));
    } finally {
      setLoading(false);
    }
  };

  const handleAddReply = async (e, postId) => {
    e.preventDefault();
    if (!replyData.content.trim()) return;
    try {
      const { data } = await api.post(`/forum/posts/${postId}/replies`, replyData);
      if (data.success) {
        setSelectedPost(data.data);
        setPosts(posts.map((p) => (p.id === postId ? data.data : p)));
        setReplyData({ content: '', authorName: '' });
      }
    } catch {
      setError(t('forum.reply_error'));
    }
  };

  const handleLikePost = async (postId) => {
    try {
      const { data } = await api.post(`/forum/posts/${postId}/like`, {
        userId: `user-${Math.random()}`,
      });
      if (data.success) {
        setPosts(posts.map((p) => (p.id === postId ? data.data : p)));
        if (selectedPost?.id === postId) {
          setSelectedPost(data.data);
        }
      }
    } catch (err) {
      console.error('Error liking post', err);
    }
  };

  const formatDate = (date) => {
    if (!date) return 'Recently';
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return 'Recently';
    return parsed.toLocaleDateString(language === 'en' ? 'en-IN' : language, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (selectedPost) {
    return (
      <div className="py-8 md:py-10 animate-fade-in">
        <div className="container mx-auto px-4 max-w-4xl space-y-6">
          <Button variant="outline" onClick={() => setSelectedPost(null)}>
            <ArrowLeft size={16} />
            <span>{t('forum.back_to_posts')}</span>
          </Button>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap justify-between items-start gap-3">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-2xl mb-2">
                    <TranslatedText text={selectedPost.title} />
                  </CardTitle>
                  <div className="flex flex-wrap items-center gap-4 theme-subtle text-xs sm:text-sm">
                    <span className="font-semibold theme-brand-text">
                      {selectedPost.authorName}
                    </span>
                    <span>{formatDate(selectedPost.createdAt)}</span>
                    <span className="inline-flex items-center gap-1">
                      <Eye size={14} /> {selectedPost.viewCount} {t('forum.views')}
                    </span>
                  </div>
                </div>
                <Badge>{t(`crops_list.${selectedPost.cropTag}`, selectedPost.cropTag)}</Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              <p className="theme-body whitespace-pre-wrap leading-relaxed">
                <TranslatedText text={selectedPost.description} />
              </p>

              <div className="flex gap-5 pt-4 border-t theme-border">
                <button
                  type="button"
                  onClick={() => handleLikePost(selectedPost.id)}
                  className="inline-flex items-center gap-2 theme-subtle hover:text-red-500 transition-colors text-sm font-semibold"
                >
                  <Heart
                    size={18}
                    className={selectedPost.likedBy?.length > 0 ? 'text-red-500 fill-red-500' : ''}
                  />
                  <span>{selectedPost.likes}</span>
                </button>
                <div className="inline-flex items-center gap-2 theme-subtle text-sm font-semibold">
                  <MessageCircle size={18} />
                  <span>
                    {selectedPost.replies.length} {t('forum.replies')}
                  </span>
                </div>
              </div>

              <div className="border-t theme-border pt-6 space-y-4">
                <h3 className="font-heading text-lg font-bold theme-heading">
                  {t('forum.replies_title')} ({selectedPost.replies.length})
                </h3>

                {selectedPost.replies.length === 0 ? (
                  <p className="theme-subtle text-center py-6 text-sm">{t('forum.no_replies')}</p>
                ) : (
                  <div className="space-y-3">
                    {selectedPost.replies.map((reply) => (
                      <div key={reply.id} className="p-4 theme-panel-muted rounded-2xl">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-semibold text-sm theme-heading">
                              {reply.authorName}
                            </p>
                            <p className="text-xs theme-subtle">{formatDate(reply.createdAt)}</p>
                          </div>
                          <span className="theme-brand-text font-semibold text-xs inline-flex items-center gap-1">
                            <Heart size={13} /> {reply.likes}
                          </span>
                        </div>
                        <p className="text-sm theme-body whitespace-pre-wrap">
                          <TranslatedText text={reply.content} />
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => handleAddReply(e, selectedPost.id)}
                  className="space-y-3 theme-panel-muted p-4 rounded-2xl"
                >
                  <input
                    type="text"
                    placeholder={t('forum.your_name_optional')}
                    value={replyData.authorName}
                    onChange={(e) => setReplyData({ ...replyData, authorName: e.target.value })}
                    className="theme-input"
                  />
                  <textarea
                    placeholder={t('forum.write_reply')}
                    rows="3"
                    value={replyData.content}
                    onChange={(e) => setReplyData({ ...replyData, content: e.target.value })}
                    className="theme-input resize-none"
                  />
                  <Button type="submit" disabled={loading} className="w-full">
                    {t('forum.add_reply')}
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-7xl space-y-6">
        <header className="flex items-center gap-3.5 animate-fade-in-up">
          <div className="p-3 rounded-2xl theme-button text-white shadow-agri">
            <MessageSquare size={26} />
          </div>
          <div>
            <h1 className="font-heading text-3xl md:text-4xl font-bold theme-heading">
              {t('forum.title')}
            </h1>
            <p className="theme-subtle text-sm sm:text-base mt-0.5">{t('forum.subtitle')}</p>
          </div>
        </header>

        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-5">
                <p className="theme-subtle text-xs font-bold uppercase tracking-wider mb-1">
                  {t('forum.total_posts')}
                </p>
                <p className="text-2xl font-bold theme-brand-text">{stats.totalPosts}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="theme-subtle text-xs font-bold uppercase tracking-wider mb-1">
                  {t('forum.replies_title')}
                </p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {stats.totalReplies}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="theme-subtle text-xs font-bold uppercase tracking-wider mb-1">
                  {t('forum.likes')}
                </p>
                <p className="text-2xl font-bold text-rose-500">{stats.totalLikes}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="theme-subtle text-xs font-bold uppercase tracking-wider mb-1">
                  {t('forum.active_crops')}
                </p>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {stats.activeCropTags}
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-3.5">
          <div className="flex-1 relative">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 theme-subtle pointer-events-none"
              size={18}
            />
            <input
              type="text"
              placeholder={t('forum.search_placeholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="theme-input pl-10"
            />
          </div>
          <select
            value={selectedCrop}
            onChange={(e) => setSelectedCrop(e.target.value)}
            className="theme-input md:w-48"
          >
            <option value="">{t('forum.all_crops')}</option>
            {cropTags.map((crop) => (
              <option key={crop} value={crop}>
                {t(`crops_list.${crop}`, crop)}
              </option>
            ))}
          </select>
          <Button onClick={() => setShowCreateForm(!showCreateForm)} className="px-5">
            <Plus size={18} />
            <span>{t('forum.new_post')}</span>
          </Button>
        </div>

        {showCreateForm && (
          <Card className="animate-fade-in">
            <CardHeader>
              <CardTitle>{t('forum.create_discussion')}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreatePost} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold theme-heading mb-1.5">
                    {t('forum.post_title')}
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder={t('forum.post_title_placeholder')}
                    className="theme-input"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold theme-heading mb-1.5">
                      {t('forum.crop_type')}
                    </label>
                    <select
                      value={formData.cropTag}
                      onChange={(e) => setFormData({ ...formData, cropTag: e.target.value })}
                      className="theme-input"
                    >
                      <option value="">{t('forum.select_crop')}</option>
                      {['Wheat', 'Rice', 'Cotton', 'Corn', 'Sugarcane', 'Potato', 'Tomato'].map(
                        (crop) => (
                          <option key={crop} value={crop}>
                            {t(`crops_list.${crop}`, crop)}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold theme-heading mb-1.5">
                      {t('forum.your_name_optional')}
                    </label>
                    <input
                      type="text"
                      value={formData.authorName}
                      onChange={(e) => setFormData({ ...formData, authorName: e.target.value })}
                      placeholder={t('forum.farmer_name_placeholder')}
                      className="theme-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold theme-heading mb-1.5">
                    {t('forum.description')}
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder={t('forum.description_placeholder')}
                    rows="4"
                    className="theme-input resize-none"
                  />
                </div>

                {error && <div className="status-danger p-3 rounded-xl text-sm">{error}</div>}

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button type="submit" disabled={loading} className="flex-1">
                    {loading ? t('forum.creating') : t('forum.create_post')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreateForm(false)}
                    className="flex-1"
                  >
                    {t('common.cancel')}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-12 theme-subtle text-sm">
              {t('forum.loading_posts')}
            </div>
          ) : posts.length === 0 ? (
            <Card>
              <CardContent className="py-14 text-center space-y-3">
                <MessageSquare className="mx-auto theme-brand-text opacity-60" size={44} />
                <p className="theme-subtle">{t('forum.no_posts')}</p>
              </CardContent>
            </Card>
          ) : (
            posts.map((post) => (
              <Card
                key={post.id}
                onClick={() => setSelectedPost(post)}
                className="agri-card-interactive cursor-pointer"
              >
                <CardContent className="p-6">
                  <div className="flex justify-between items-start gap-3 mb-2.5">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-heading text-lg font-bold theme-heading hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                        <TranslatedText text={post.title} />
                      </h3>
                      <p className="theme-subtle text-xs mt-1">
                        {t('forum.by')} {post.authorName}
                      </p>
                    </div>
                    <Badge>{t(`crops_list.${post.cropTag}`, post.cropTag)}</Badge>
                  </div>

                  <p className="theme-body text-sm line-clamp-2 mb-4">
                    <TranslatedText text={post.description} />
                  </p>

                  <div className="flex flex-wrap items-center gap-5 theme-subtle text-xs sm:text-sm">
                    <span className="inline-flex items-center gap-1.5">
                      <Heart size={15} /> {post.likes}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPost(post);
                      }}
                      className="inline-flex items-center gap-1.5 hover:text-primary-600 transition-colors"
                    >
                      <MessageSquare size={15} /> {t('forum.reply')}
                    </button>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle size={15} /> {post.replies.length}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Eye size={15} /> {post.viewCount}
                    </span>
                    <span className="ml-auto text-xs">{formatDate(post.createdAt)}</span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
