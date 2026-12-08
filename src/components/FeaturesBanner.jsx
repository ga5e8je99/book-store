import React from 'react';

export default function FeaturesBanner() {
  const features = [
    {
      icon: 'fa-shipping-fast',
      title: 'Free Express Shipping',
      desc: 'On all orders over $50'
    },
    {
      icon: 'fa-shield-check',
      title: 'Cash on Delivery Checkout',
      desc: 'Orders recorded in our database'
    },
    {
      icon: 'fa-headset',
      title: '24/7 Dedicated Support',
      desc: 'Expert literary consultations'
    },
    {
      icon: 'fa-rotate-left',
      title: 'Product & Order Dashboard',
      desc: 'Manage books and recorded orders'
    }
  ];

  return (
    <section className="features-banner" data-aos="fade-up">
      <div className="features-grid">
        {features.map((feat, i) => (
          <div
            key={i}
            className="feature-box"
            data-aos="fade-up"
            data-aos-delay={i * 100}
            data-aos-duration="600"
          >
            <div className="feature-icon-circle">
              <i className={`fas ${feat.icon}`}></i>
            </div>
            <div className="feature-info">
              <h6>{feat.title}</h6>
              <p>{feat.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
