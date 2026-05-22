import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  Send, 
  Search, 
  MoreVertical, 
  Phone, 
  Video, 
  Paperclip,
  Smile,
  MessageCircle,
  Clock,
  CheckCheck
} from 'lucide-react';
import { format } from 'date-fns';
import Navbar from './Navbar';

const Messages = ({ user, onLogout }) => {
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const messagesEndRef = useRef(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (activeConversation) {
      fetchMessages(activeConversation.id);
    }
  }, [activeConversation, fetchMessages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const fetchConversations = useCallback(async () => {
    try {
      // Mock conversations for demo
      const mockConversations = [
        {
          id: 'conv1',
          participantId: 'dist1',
          participantName: 'ABC Baby Products',
          participantType: 'distributor',
          lastMessage: 'Thank you for your order! We will process it within 24 hours.',
          lastMessageTime: new Date(Date.now() - 2 * 60 * 60 * 1000),
          unreadCount: 2,
          online: true
        },
        {
          id: 'conv2',
          participantId: 'ret1',
          participantName: 'Little Stars Baby Store',
          participantType: 'retailer',
          lastMessage: 'Do you have baby formula in stock?',
          lastMessageTime: new Date(Date.now() - 4 * 60 * 60 * 1000),
          unreadCount: 0,
          online: false
        },
        {
          id: 'conv3',
          participantId: 'dist2',
          participantName: 'Premium Baby Care Distributors',
          participantType: 'distributor',
          lastMessage: 'We have a special discount offer for you!',
          lastMessageTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
          unreadCount: 1,
          online: true
        }
      ];
      
      setConversations(mockConversations);
      if (mockConversations.length > 0) {
        setActiveConversation(mockConversations[0]);
      }
    } catch (error) {
      toast.error('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMessages = useCallback(async (conversationId) => {
    try {
      // Mock messages for demo
      const mockMessages = [
        {
          id: 'msg1',
          sender_id: 'dist1',
          receiver_id: user.id,
          content: 'Hello! I see you\'re interested in our baby formula products. How can I help you today?',
          timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
          read: true,
          message_type: 'text'
        },
        {
          id: 'msg2',
          sender_id: user.id,
          receiver_id: 'dist1',
          content: 'Hi! Yes, I\'m looking for organic baby formula. Do you have any in stock?',
          timestamp: new Date(Date.now() - 23 * 60 * 60 * 1000),
          read: true,
          message_type: 'text'
        },
        {
          id: 'msg3',
          sender_id: 'dist1',
          receiver_id: user.id,
          content: 'Absolutely! We have several organic options available. The most popular is our Premium Organic Formula - ₹850 per pack. Would you like me to send you the product details?',
          timestamp: new Date(Date.now() - 22 * 60 * 60 * 1000),
          read: true,
          message_type: 'text'
        },
        {
          id: 'msg4',
          sender_id: user.id,
          receiver_id: 'dist1',
          content: 'That sounds great! Yes, please send me the details. Also, what\'s the minimum order quantity?',
          timestamp: new Date(Date.now() - 21 * 60 * 60 * 1000),
          read: true,
          message_type: 'text'
        },
        {
          id: 'msg5',
          sender_id: 'dist1',
          receiver_id: user.id,
          content: 'Thank you for your order! We will process it within 24 hours.',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
          read: false,
          message_type: 'text'
        }
      ];
      
      setMessages(mockMessages);
    } catch (error) {
      toast.error('Failed to load messages');
    }
  }, [user.id]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversation) return;

    setSendingMessage(true);
    try {
      const messageData = {
        receiver_id: activeConversation.participantId,
        content: newMessage.trim(),
        message_type: 'text'
      };

      // Add message to local state immediately for better UX
      const tempMessage = {
        id: `temp-${Date.now()}`,
        sender_id: user.id,
        receiver_id: activeConversation.participantId,
        content: newMessage.trim(),
        timestamp: new Date(),
        read: false,
        message_type: 'text'
      };

      setMessages(prev => [...prev, tempMessage]);
      setNewMessage('');

      // In a real implementation, this would send to the API
      // await axios.post('/messages', messageData);
      
      // Update conversation last message
      setConversations(prev => 
        prev.map(conv => 
          conv.id === activeConversation.id 
            ? { ...conv, lastMessage: newMessage.trim(), lastMessageTime: new Date() }
            : conv
        )
      );

      toast.success('Message sent!');
    } catch (error) {
      toast.error('Failed to send message');
      // Remove the temporary message on error
      setMessages(prev => prev.filter(msg => !msg.id.startsWith('temp-')));
    } finally {
      setSendingMessage(false);
    }
  };

  const formatMessageTime = (timestamp) => {
    const now = new Date();
    const messageDate = new Date(timestamp);
    const diffInHours = Math.abs(now - messageDate) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return format(messageDate, 'HH:mm');
    } else {
      return format(messageDate, 'MMM dd, HH:mm');
    }
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  const filteredConversations = conversations.filter(conv =>
    conv.participantName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} onLogout={onLogout} currentPage="messages" />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar user={user} onLogout={onLogout} currentPage="messages" />
      
      <main className="px-6 lg:px-8 py-8" data-testid="messages-main">
        <div className="max-w-7xl mx-auto">
          <div className="bg-card rounded-3xl border border-border overflow-hidden" style={{ height: 'calc(100vh - 200px)' }}>
            <div className="grid lg:grid-cols-3 h-full">
              {/* Conversations List */}
              <div className="lg:col-span-1 border-r border-border flex flex-col">
                <div className="p-6 border-b border-border">
                  <h2 className="font-heading text-2xl font-bold text-foreground mb-4">Messages</h2>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search conversations..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="input-field pl-10"
                      data-testid="search-conversations"
                    />
                  </div>
                </div>
                
                <div className="flex-1 overflow-y-auto">
                  {filteredConversations.length > 0 ? (
                    filteredConversations.map((conversation) => (
                      <div
                        key={conversation.id}
                        onClick={() => setActiveConversation(conversation)}
                        className={`p-4 border-b border-border cursor-pointer transition-colors hover:bg-muted/30 ${
                          activeConversation?.id === conversation.id ? 'bg-primary/5 border-r-2 border-r-primary' : ''
                        }`}
                        data-testid={`conversation-${conversation.id}`}
                      >
                        <div className="flex items-start space-x-3">
                          <div className="relative">
                            <Avatar className="w-12 h-12">
                              <AvatarFallback className={`${
                                conversation.participantType === 'retailer' ? 'bg-primary' : 'bg-secondary'
                              } text-white`}>
                                {getInitials(conversation.participantName)}
                              </AvatarFallback>
                            </Avatar>
                            {conversation.online && (
                              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-secondary rounded-full border-2 border-white"></div>
                            )}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <h3 className="font-medium text-foreground truncate">{conversation.participantName}</h3>
                              <div className="flex items-center space-x-2">
                                <span className="text-xs text-muted-foreground">
                                  {formatMessageTime(conversation.lastMessageTime)}
                                </span>
                                {conversation.unreadCount > 0 && (
                                  <Badge className="bg-primary text-white text-xs min-w-[18px] h-[18px] flex items-center justify-center p-0">
                                    {conversation.unreadCount}
                                  </Badge>
                                )}
                              </div>
                            </div>
                            
                            <div className="flex items-center justify-between">
                              <p className="text-sm text-muted-foreground truncate pr-2">
                                {conversation.lastMessage}
                              </p>
                              <Badge className={`text-xs ${
                                conversation.participantType === 'retailer' ? 'badge-primary' : 'badge-secondary'
                              }`}>
                                {conversation.participantType}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center">
                      <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground">No conversations found</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Chat Area */}
              <div className="lg:col-span-2 flex flex-col">
                {activeConversation ? (
                  <>
                    {/* Chat Header */}
                    <div className="p-6 border-b border-border bg-muted/20">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Avatar className="w-10 h-10">
                            <AvatarFallback className={`${
                              activeConversation.participantType === 'retailer' ? 'bg-primary' : 'bg-secondary'
                            } text-white`}>
                              {getInitials(activeConversation.participantName)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <h3 className="font-medium text-foreground">{activeConversation.participantName}</h3>
                            <p className="text-sm text-muted-foreground">
                              {activeConversation.online ? 'Online' : 'Last seen recently'}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <Button variant="ghost" size="sm" className="p-2">
                            <Phone className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="p-2">
                            <Video className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="p-2">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-4" data-testid="messages-container">
                      {messages.map((message) => {
                        const isOwnMessage = message.sender_id === user.id;
                        return (
                          <div
                            key={message.id}
                            className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                            data-testid={`message-${message.id}`}
                          >
                            <div
                              className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl space-y-1 ${
                                isOwnMessage
                                  ? 'bg-primary text-primary-foreground rounded-br-md'
                                  : 'bg-muted text-foreground rounded-bl-md'
                              }`}
                            >
                              <p className="text-sm">{message.content}</p>
                              <div className={`flex items-center justify-end space-x-1 text-xs ${
                                isOwnMessage ? 'text-primary-foreground/70' : 'text-muted-foreground'
                              }`}>
                                <span>{formatMessageTime(message.timestamp)}</span>
                                {isOwnMessage && (
                                  <CheckCheck className={`w-3 h-3 ${
                                    message.read ? 'text-secondary' : 'text-primary-foreground/50'
                                  }`} />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Message Input */}
                    <div className="p-6 border-t border-border bg-muted/20">
                      <form onSubmit={sendMessage} className="flex items-end space-x-3">
                        <Button type="button" variant="ghost" size="sm" className="p-2 mb-2">
                          <Paperclip className="w-4 h-4" />
                        </Button>
                        
                        <div className="flex-1">
                          <Input
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder="Type your message..."
                            className="input-field min-h-[48px] py-3"
                            disabled={sendingMessage}
                            data-testid="message-input"
                          />
                        </div>
                        
                        <Button type="button" variant="ghost" size="sm" className="p-2 mb-2">
                          <Smile className="w-4 h-4" />
                        </Button>
                        
                        <Button 
                          type="submit" 
                          disabled={!newMessage.trim() || sendingMessage}
                          className="btn-primary mb-2"
                          data-testid="send-message-btn"
                        >
                          {sendingMessage ? (
                            <Clock className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                        </Button>
                      </form>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center">
                    <div className="text-center space-y-3">
                      <MessageCircle className="w-16 h-16 text-muted-foreground mx-auto" />
                      <h3 className="font-heading text-lg font-semibold text-foreground">Select a conversation</h3>
                      <p className="text-muted-foreground">Choose a conversation from the sidebar to start messaging.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Messages;