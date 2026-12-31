-- Only database triggers (SECURITY DEFINER) queue notifications; clients must not call this.
REVOKE ALL ON FUNCTION public.queue_message_notification(notification_conversation_kind, uuid, uuid, uuid, boolean)
  FROM PUBLIC, anon, authenticated;
