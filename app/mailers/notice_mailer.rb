# One plain email for anything Notify tells someone: a title, a line or two
# and a link to the page about it.
class NoticeMailer < ApplicationMailer
  def notice(user, subject:, body:, url:)
    @user = user
    @body = body
    @url = url
    mail to: user.email, subject: "#{subject} | TG-Homes"
  end

  # The owner's reply to someone who chatted from the website without an account.
  def visitor_reply(conversation, body, url:)
    @name = conversation.visitor_name
    @body = body
    @url = url
    mail to: conversation.visitor_email, subject: "Reply from TG-Homes"
  end
end
