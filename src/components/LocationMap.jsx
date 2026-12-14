// ==========================================
// LocationMap.jsx — สถานที่จัดงาน + ที่พักแนะนำ
// ==========================================
// แก้ไขได้ที่ส่วนนี้:
//   - ชื่อสถานที่จัดงาน: แก้ใน <h3> "อรัญประเทศ" และ <p> ที่อยู่
//   - ลิงก์แผนที่สถานที่จัดงาน: แก้ href ในปุ่ม "เปิดนำทางสถานที่จัดงาน"
//   - เพิ่ม/แก้/ลบที่พักแนะนำ: แก้ในส่วน <a href="..."> แต่ละรายการ
//   - หัวข้อ: แก้ข้อความใน <h2> "Location" และ <p> "สถานที่จัดงาน"

import React from 'react';
import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import config from '../data/config.json';

const LocationMap = () => {
  const { location } = config;

  return (
    <section className="section-padding" style={{ backgroundColor: 'var(--secondary)' }}>
      <div className="container">

        {/* ==========================================
            หัวข้อและหัวข้อย่อย
            แก้ข้อความใน <h2> และ <p>
        ========================================== */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center"
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '15px', marginBottom: '10px' }}>
            <span style={{ fontSize: '1.8rem', animation: 'bounce 2s infinite' }}>🏰</span>
            <h2 className="section-title" style={{ margin: 0 }}>{location?.title || 'Location'}</h2> 
            <span style={{ fontSize: '1.8rem', animation: 'bounce 2s infinite' }}>📍</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
            <span style={{ height: '1px', width: '40px', backgroundColor: 'var(--primary)', opacity: 0.5 }}></span>
            <span style={{ color: 'var(--primary)', fontSize: '0.8rem' }}>✧</span>
            <span style={{ height: '1px', width: '40px', backgroundColor: 'var(--primary)', opacity: 0.5 }}></span>
          </div>
          <p className="section-subtitle">{location?.subtitle || 'สถานที่จัดงาน'}</p>
        </motion.div>

        {/* Layout 2 คอลัมน์: สถานที่จัดงาน (ซ้าย) + ที่พักแนะนำ (ขวา) */}
        <div className="location-grid" style={{ maxWidth: '1000px', margin: '0 auto', display: 'grid', gap: '30px', alignItems: 'stretch' }}>
          
          {/* ==========================================
              กล่องซ้าย: สถานที่จัดงาน
              แก้ชื่อสถานที่, ที่อยู่, และลิงก์แผนที่ได้ที่นี่
          ========================================== */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="glass-panel"
            style={{ padding: '30px', textAlign: 'center', width: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}
          >
            <MapPin size={40} color="var(--primary)" style={{ marginBottom: '15px' }} />
            
            {/* ชื่อสถานที่จัดงาน */}
            <h3 style={{ fontSize: '1.5rem', marginBottom: '10px' }}>{location?.venueName || 'อรัญประเทศ'}</h3>
            
            {/* ที่อยู่ */}
            <p 
              style={{ color: 'var(--text-light)', marginBottom: '20px' }}
              dangerouslySetInnerHTML={{ __html: location?.venueAddress || 'อำเภออรัญประเทศ<br/>จังหวัดสระแก้ว' }}
            />
            
            {/* กลุ่มปุ่มเปิดแผนที่ Google Maps (Universal Link ล็อคจุดผ่านปากซอยถนนหลัก รองรับทั้ง iOS และ Android) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', maxWidth: '300px' }}>
              <a 
                href={location?.mapLink1 || "https://www.google.com/maps/dir/?api=1&destination=13.7096973,102.4374017&waypoints=13.717218,102.452692&travelmode=driving"}  // ลิงก์งานเช้า (ล็อคเข้าทางปากซอยหลัก)
                target="_blank" 
                rel="noopener noreferrer"
                className="btn btn-secondary"
                style={{ width: '100%' }}
              >
                {location?.mapLabel1 || "เปิดนำทางสถานที่จัดงาน"}
              </a>
              <a 
                href={location?.mapLink2 || "https://www.google.com/maps/dir/?api=1&destination=13.712136,102.437488&waypoints=13.717218,102.452692&travelmode=driving"}  // ลิงก์ฉลองมงคลสมรส (ล็อคเข้าทางปากซอยหลัก)
                target="_blank" 
                rel="noopener noreferrer"
                className="btn btn-secondary"
                style={{ width: '100%' }}
              >
                {location?.mapLabel2 || "ฉลองมงคลสมรส"}
              </a>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-light)', margin: '4px 0 0 0', lineHeight: '1.4' }}>
                *ระบบล็อคเส้นทางให้วิ่งเข้าทางถนนหลักอัตโนมัติ
              </p>

              {/* กล่องคำแนะนำจุดกลับรถใกล้กว่าบนถนน สก.2089 */}
              <div style={{
                marginTop: '6px',
                padding: '12px 14px',
                borderRadius: '12px',
                backgroundColor: '#fff8fa',
                border: '1px solid #f0c4cf',
                textAlign: 'left',
                fontSize: '0.78rem',
                color: '#5c4334',
                lineHeight: '1.5'
              }}>
                <div style={{ fontWeight: '600', color: 'var(--primary-dark)', marginBottom: '4px' }}>
                  💡 คำแนะนำเส้นทาง (เส้น สก.2089)
                </div>
                <div>
                  หากมาจาก ถ.สุวรรณศร มีจุดกลับรถใกล้กว่าไม่ต้องขับเลยไปไกล (พอกลับรถแล้ว Google Maps จะปรับเส้นทางเข้าซอยให้เองอัตโนมัติ)
                </div>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=13.707042,102.451798"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    marginTop: '8px',
                    padding: '5px 12px',
                    borderRadius: '16px',
                    backgroundColor: '#ffffff',
                    border: '1px solid var(--primary)',
                    color: 'var(--primary-dark)',
                    fontSize: '0.76rem',
                    fontWeight: '600',
                    textDecoration: 'none'
                  }}
                >
                  <MapPin size={13} /> ดูพิกัดจุดกลับรถ
                </a>
              </div>
            </div>
          </motion.div>

          {/* ==========================================
              กล่องขวา: ที่พักแนะนำ
              เพิ่ม/ลบที่พักโดยเพิ่ม/ลบ <a href="..."> แต่ละรายการ
              แก้ชื่อที่พักใน <span> และลิงก์แผนที่ใน href
          ========================================== */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="glass-panel"
            style={{ padding: '30px', width: '100%', backgroundColor: 'var(--white)' }}
          >
            <h3 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontSize: '1.3rem', marginBottom: '20px', textAlign: 'center', color: 'var(--primary-dark)' }}>
              <span style={{ fontSize: '1.5rem' }}>🏨</span> ที่พักแนะนำ (Accommodations) <span style={{ fontSize: '1.5rem' }}>🛏️</span>
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              {/* ที่พักที่ 1 */}
              <a href="https://www.google.com/maps/search/?api=1&query=13.723760,102.456628" target="_blank" rel="noopener noreferrer" 
                 style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '14px 15px', border: '1px solid var(--border-color)', borderRadius: '12px', textDecoration: 'none', color: 'var(--text-color)' }}>
                <span style={{ fontWeight: 500 }}>1. เหมือนฝัน รีสอร์ท</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary-dark)', backgroundColor: '#fff5f7', border: '1px solid #f0c4cf', padding: '3px 9px', borderRadius: '14px', whiteSpace: 'nowrap' }}>
                    ~5.7 กม.
                  </span>
                  <MapPin size={18} color="var(--primary)" />
                </div>
              </a>
              
              {/* ที่พักที่ 2 */}
              <a href="https://www.google.com/maps/search/?api=1&query=13.719301,102.461365" target="_blank" rel="noopener noreferrer" 
                 style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '14px 15px', border: '1px solid var(--border-color)', borderRadius: '12px', textDecoration: 'none', color: 'var(--text-color)' }}>
                <span style={{ fontWeight: 500 }}>2. บ้านเรา รีสอร์ท</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary-dark)', backgroundColor: '#fff5f7', border: '1px solid #f0c4cf', padding: '3px 9px', borderRadius: '14px', whiteSpace: 'nowrap' }}>
                    ~6.6 กม.
                  </span>
                  <MapPin size={18} color="var(--primary)" />
                </div>
              </a>

              {/* ที่พักที่ 3 */}
              <a href="https://maps.app.goo.gl/FH6Ga9Gi87ZJkgso8" target="_blank" rel="noopener noreferrer" 
                 style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '14px 15px', border: '1px solid var(--border-color)', borderRadius: '12px', textDecoration: 'none', color: 'var(--text-color)' }}>
                <span style={{ fontWeight: 500 }}>3. มูนสมาย</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary-dark)', backgroundColor: '#fff5f7', border: '1px solid #f0c4cf', padding: '3px 9px', borderRadius: '14px', whiteSpace: 'nowrap' }}>
                    ~13.3 กม.
                  </span>
                  <MapPin size={18} color="var(--primary)" />
                </div>
              </a>

              {/* ที่พักที่ 4 */}
              <a href="https://www.google.com/maps/search/?api=1&query=13.707319,102.484331" target="_blank" rel="noopener noreferrer" 
                 style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '14px 15px', border: '1px solid var(--border-color)', borderRadius: '12px', textDecoration: 'none', color: 'var(--text-color)' }}>
                <span style={{ fontWeight: 500 }}>4. อัญชันรีสอร์ท</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary-dark)', backgroundColor: '#fff5f7', border: '1px solid #f0c4cf', padding: '3px 9px', borderRadius: '14px', whiteSpace: 'nowrap' }}>
                    ~9.4 กม.
                  </span>
                  <MapPin size={18} color="var(--primary)" />
                </div>
              </a>

              {/* เพิ่มที่พักใหม่ได้ที่นี่ โดยคัดลอก <a>...</a> ด้านบน */}
            </div>
          </motion.div>
        </div>
      </div>

      {/* CSS Responsive: บนมือถือแสดงเป็น 1 คอลัมน์, บน Desktop แสดง 2 คอลัมน์ */}
      <style>{`
        .location-grid {
          grid-template-columns: 1fr;
        }
        @media (min-width: 768px) {
          .location-grid {
            grid-template-columns: 1fr 1fr;
          }
        }
      `}</style>
    </section>
  );
};

export default LocationMap;
