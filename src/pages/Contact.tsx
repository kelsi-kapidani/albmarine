import { EnvironmentFilled, MailFilled, PhoneFilled } from '@ant-design/icons';
import { Button, Form, Input, message } from 'antd';
import emailjs from 'emailjs-com';
import { useState } from 'react';

const contactEmail = 'albship@gmail.com';
const supportEmail = 'support@albmarine.eu';
const mapsUrl = 'https://www.google.com/maps/place/Rruga+Egnatia,+Durr%C3%ABs,+Albania/@41.3137734,19.4469149,17z/data=!3m1!4b1!4m6!3m5!1s0x134fda4a3ff9bfef:0xd1ee706d8b7a20a7!8m2!3d41.3137694!4d19.4494898!16s%2Fg%2F1w02gxrc';
// Created with Google Maps → Share → Embed a map, using the existing Contact page location.
const embedUrl = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2996.7744816504496!2d19.449489799999995' +
    '!3d41.3137694!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x134fda4a3ff9bfef%3A0xd1ee706d8b7a20a7' +
    '!2sRruga%20Egnatia%2C%20Durr%C3%ABs%2C%20Albania!5e0!3m2!1sen!2sus!4v1795980671406!5m2!1sen!2sus';

type ContactValues = { name: string; email: string; message: string };

export function Contact() {
    const [form] = Form.useForm<ContactValues>();
    const [notifications, notificationsHolder] = message.useMessage();
    const [sending, setSending] = useState(false);

    async function sendEmail(values: ContactValues) {
        if (sending) return;

        const templateParams = { from_name: values.name.trim(), from_email: values.email.trim(), message: values.message.trim() };
        setSending(true);
        try {
            await emailjs.send('service_6w5og6e', 'template_e37n3p4', templateParams, 'kZ5WkB9cWkrSbsnBT');
            notifications.success('Email sent successfully!');
            form.resetFields();
        } catch {
            notifications.error('Failed to send email. Please try again.');
        } finally {
            setSending(false);
        }
    }

    return (
        <main className="albmarine-public-content albmarine-contact-page">
            {notificationsHolder}
            <h1 className="albmarine-public-heading">Get in Touch</h1>
            <iframe className="albmarine-contact-map" src={embedUrl} title="Google map of Rruga Egnatia, Durrës"
                loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
            <p className="albmarine-contact-map-link">
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
            </p>

            <div className="albmarine-contact-grid">
                <section aria-labelledby="contact-form-title">
                    <h2 id="contact-form-title">Send Us a Message</h2>
                    <Form form={form} layout="vertical" onFinish={sendEmail}>
                        <Form.Item label="Your Name" name="name" rules={[{ required: true, whitespace: true, message: 'Please enter your name' }]}>
                            <Input placeholder="Your name" autoComplete="name" />
                        </Form.Item>
                        <Form.Item label="Your Email" name="email" rules={[
                            { required: true, message: 'Please enter your email' },
                            { type: 'email', message: 'Enter a valid email' },
                        ]}>
                            <Input type="email" placeholder="Your email" autoComplete="email" />
                        </Form.Item>
                        <Form.Item label="Your Message" name="message" rules={[{ required: true, whitespace: true, message: 'Please enter your message' }]}>
                            <Input.TextArea placeholder="Your message" rows={6} maxLength={500} />
                        </Form.Item>
                        <Form.Item style={{ marginBottom: 0 }}>
                            <Button className="albmarine-contact-submit" type="primary" htmlType="submit" loading={sending} block>Send</Button>
                        </Form.Item>
                    </Form>
                </section>
                <section className="albmarine-contact-info" aria-labelledby="contact-info-title">
                    <h2 id="contact-info-title">Contact Info</h2>
                    <p>You are welcome to get in touch with us if you have any questions.</p>
                    <ul>
                        <li><a href="tel:+355682050835"><PhoneFilled aria-hidden="true" />+355 68 2050835</a></li>
                        <li><a href={'mailto:' + contactEmail}><MailFilled aria-hidden="true" />{contactEmail}</a></li>
                        <li><span><EnvironmentFilled aria-hidden="true" />Lagjia Nr. 3, Rruga Egnatia, Durrës</span></li>
                    </ul>
                    <section className="albmarine-contact-support" aria-labelledby="technical-support-title">
                        <h3 id="technical-support-title">Technical Support</h3>
                        <a href={'mailto:' + supportEmail}><MailFilled aria-hidden="true" />{supportEmail}</a>
                    </section>
                </section>
            </div>
        </main>
    );
}
