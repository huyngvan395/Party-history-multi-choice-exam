# 🇻🇳 Ôn thi Trắc nghiệm & Lý thuyết Lịch sử Đảng Cộng sản Việt Nam

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=111827)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

---

## 📖 Giới thiệu dự án

**Lịch sử Đảng CSVN — Hệ thống ôn luyện Lý thuyết & Trắc nghiệm thông minh** là ứng dụng web chạy 100% phía client (Client-Side SPA), được xây dựng theo lộ trình học chuẩn hóa: **Học Lý thuyết trọng tâm → Luyện sâu theo Mục → Thi thử thực chiến → Sổ tay câu sai**.

Toàn bộ dữ liệu bám sát 100% giáo trình 3 chương của Bộ GD&ĐT, kết hợp kho **Lý thuyết trọng tâm 4 tầng** (49 đơn vị kiến thức, 191 ý cốt lõi, 40 trích dẫn văn kiện, 55 cảnh báo bẫy đề thi) và ngân hàng **289 câu hỏi trắc nghiệm đã kiểm định thực tế (fact-check)** sau khi chuẩn hóa bộ đề mẫu & hợp nhất 3 tài liệu Studocu:

- **Chương 1 (1930 – 1945):** Đảng Cộng sản Việt Nam ra đời và lãnh đạo đấu tranh giành chính quyền *(116 câu — 7 mục chuyên đề `1.1.1` → `1.2.3`)*.
- **Chương 2 (1945 – 1975):** Đảng lãnh đạo hai cuộc kháng chiến, hoàn thành giải phóng dân tộc, thống nhất đất nước *(90 câu — 7 mục chuyên đề `2.1.1` → `2.2.3`)*.
- **Chương 3 (1975 – Nay):** Đảng lãnh đạo cả nước quá độ lên chủ nghĩa xã hội và tiến hành công cuộc đổi mới *(83 câu — 6 mục chuyên đề `3.1` → `3.6`)*.

---

## ✨ Tính năng nổi bật

### 1. 🧭 Lý thuyết trọng tâm phân cấp 4 tầng *(Mới)*
- **Cấu trúc phân cấp chặt chẽ:** **Chương (Tổng quan) → Mục lớn → Mục nhỏ (khớp 1–1 với 20 `sectionId` trắc nghiệm) → Đơn vị kiến thức chi tiết**.
- **Bố cục 2 cột chuẩn tài liệu học tập (Responsive Drawer trên Mobile):**
  - **Cột trái:** Cây mục lục Accordion 3 cấp đóng/mở linh hoạt, thanh **Tìm kiếm nhanh không phân biệt dấu tiếng Việt** (tìm văn kiện, năm, hội nghị, nhân vật...) và đánh dấu tick xanh các mục đã nắm vững.
  - **Cột phải:** Breadcrumb tương tác, thẻ tóm tắt tổng quan Chương/Mục lớn, badge mốc thời gian, khung trích dẫn văn kiện/khẩu hiệu và hộp cảnh báo màu hổ phách **"Lưu ý dễ nhầm khi thi"**.
- **Chế độ Ôn cấp tốc (Quick Review):** Bật/tắt chế độ *"Chỉ xem Mốc thời gian & Từ khóa cốt lõi"* để rà soát nhanh trước giờ thi.
- **Đánh dấu đã thuộc & Liên kết trực tiếp sang Trắc nghiệm:** Lưu tiến độ thuộc từng mục vào `localStorage` (hiển thị thanh tiến độ % trên cả sidebar và Dashboard) và nút **"Luyện trắc nghiệm mục này ngay (X câu)"** mở thẳng đúng `sectionId` / mục lớn / toàn chương tương ứng.

### 2. 📚 Luyện theo Chương & Mục (Học sâu)
- Tự động phân nhóm cây kiến thức theo **Chương → Mục nhỏ**, cho phép chọn toàn bộ 1 chương hoặc tick kết hợp nhiều mục nhỏ bất kỳ.
- Lọc câu hỏi theo mức độ nhận thức: **Tất cả**, **Nhận biết**, **Thông hiểu**, **Vận dụng**.
- Tùy chọn bật/tắt **xáo trộn thứ tự câu hỏi** và **xáo trộn 4 đáp án A/B/C/D** bằng thuật toán **Fisher-Yates** (tự động cập nhật chính xác `correctIndex`).
- Khóa câu ngay khi chọn đáp án, tô màu xanh/đỏ trực quan, mở ngay khung **Giải thích chi tiết** và hỗ trợ nút **Lưu vào Sổ tay ghi nhớ (Bookmark)**.

### 3. ⏱️ Luyện đề tổng hợp (Thi thử thực chiến)
- Cấu hình đề linh hoạt: chọn số lượng câu (**20 / 40 / 50 / 60 câu**), thời gian làm bài (**15 / 30 / 45 / 60 phút**) và phạm vi trộn đề (1 chương, 2 chương hoặc trộn ngẫu nhiên toàn bộ 3 chương).
- Phòng thi chuẩn thực chiến: **đồng hồ đếm ngược tự động nộp bài khi hết giờ**, **Bảng điều hướng câu hỏi (Question Palette)** hiển thị trạng thái *Chưa làm / Đã làm / Đặt cờ xem lại (Flag)*.
- Màn hình kết quả chi tiết: chấm điểm **thang 10**, phân tích biểu đồ **% làm đúng theo từng Chương và từng Mục** giúp phát hiện chính xác lỗ hổng kiến thức, hỗ trợ lọc xem riêng **Các câu làm sai** kèm giải thích chi tiết.

### 4. 🧠 Sổ tay câu sai, Sổ tay ghi nhớ & Dashboard
- Tự động gom toàn bộ câu trả lời sai (ở cả chế độ Luyện tập và Thi thử) vào **Sổ tay câu sai** lưu trên `localStorage`.
- Cơ chế ôn tập lặp lại thông minh: khi vào chế độ luyện lại câu sai và trả lời **đúng 2 lần liên tiếp**, hệ thống sẽ **tự động gỡ** câu hỏi đó khỏi danh sách sai.
- Màn hình **Dashboard** theo dõi đồng thời **% lý thuyết đã thuộc** và **% trắc nghiệm hoàn thành** trên từng chương, điểm trung bình thi thử, số câu cần ôn và lịch sử các lần thi gần đây.

### 5. 🎨 Trải nghiệm học tập tối ưu
- Giao diện học thuật hiện đại, dịu mắt khi ôn thi lâu, đồng bộ hoàn toàn **Light Mode / Dark Mode**.
- Thiết kế **Responsive** tối ưu cho cả máy tính và điện thoại di động.
- Hỗ trợ **phím tắt bàn phím**: nhấn `1`, `2`, `3`, `4` hoặc `A`, `B`, `C`, `D` để chọn đáp án; phím mũi tên `←` / `→` để chuyển câu trước/sau.

---

## 🛠️ Công nghệ sử dụng

- **Frontend:** [React 19](https://react.dev/) + [Vite 6](https://vite.dev/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Lưu trữ tiến độ:** Browser `localStorage` (không cần backend/database)
- **Xử lý & Kiểm định dữ liệu:** Python (`zipfile`, `xml.etree.ElementTree`, `pymupdf`) & Node.js Validators (`validate_quiz.js`, `validate_theory.js`)

---

## 📁 Cấu trúc thư mục

```text
LSD_multi-choice_exam/
├── docs/                           # Bản trích xuất giáo trình (.md) & tài liệu mẫu (bỏ qua *.pdf nặng)
│   ├── extracted_c1.md             # Nội dung 116 slide Chương 1 đã giải mã TCVN3/VNI -> Unicode
│   ├── extracted_c2.md             # Nội dung 78 slide Chương 2
│   ├── extracted_c3.md             # Nội dung 112 slide Chương 3
│   └── ngan_hang_mau_c1.md         # Bộ câu hỏi mẫu chuẩn đề thi học phần Chương 1
├── scripts/
│   ├── extract_pptx.py             # Script trích xuất .pptx & tự động giải mã font TCVN3/VNI
│   ├── extract_studocu_pdfs.py     # Script trích xuất text sạch từ tài liệu PDF Studocu
│   ├── validate_quiz.js            # Script kiểm định tự động 289 câu hỏi (JSON, trùng lặp, font)
│   └── validate_theory.js          # Script kiểm định schema 4 tầng & đối khớp 1-1 sectionId lý thuyết
├── src/
│   ├── components/
│   │   ├── Navbar.jsx              # Thanh điều hướng (Lý thuyết -> Luyện sâu -> Thi thử -> Sổ tay -> Tổng quan)
│   │   ├── TheoryView.jsx          # Phân hệ Lý thuyết 4 tầng: bố cục 2 cột, tìm kiếm, Quick Review & Drawer
│   │   ├── DashboardView.jsx       # Thống kê tiến độ lý thuyết & trắc nghiệm từng chương, lịch sử thi thử
│   │   ├── PracticeView.jsx        # Chọn cây Chương/Mục (nhận pre-select từ Lý thuyết), lọc độ khó & xáo trộn
│   │   ├── PracticeSession.jsx     # Phiên luyện tập chuyên sâu (dùng chung cho Luyện sâu & Ôn sai)
│   │   ├── ExamView.jsx            # Cấu hình đề, phòng thi đếm ngược, Palette & phân tích kết quả
│   │   └── ReviewView.jsx          # Quản lý Sổ tay câu sai (quy tắc đúng 2 lần) & Sổ tay ghi nhớ
│   ├── data/
│   │   ├── theory/
│   │   │   ├── theory_c1.json      # Lý thuyết trọng tâm Chương 1 (7 mục, 21 đơn vị kiến thức)
│   │   │   ├── theory_c2.json      # Lý thuyết trọng tâm Chương 2 (7 mục, 14 đơn vị kiến thức)
│   │   │   ├── theory_c3.json      # Lý thuyết trọng tâm Chương 3 (6 mục, 14 đơn vị kiến thức)
│   │   │   └── index.js            # Export tổng hợp & tra cứu lý thuyết theo chapter/sectionId
│   │   ├── chuong1.json            # 116 câu hỏi Chương 1 (1930 - 1945)
│   │   ├── chuong2.json            # 90 câu hỏi Chương 2 (1945 - 1975)
│   │   ├── chuong3.json            # 83 câu hỏi Chương 3 (1975 - nay)
│   │   └── index.js                # Export tổng hợp & hàm dựng cây Chương/Mục tự động
│   ├── hooks/
│   │   ├── useStudyProgress.js     # Quản lý tiến độ lý thuyết, trắc nghiệm, Sổ tay sai & lịch sử localStorage
│   │   ├── useTheme.js             # Quản lý Light / Dark Mode
│   │   └── useKeyboardShortcuts.js # Phím tắt 1-4 / A-D và mũi tên ← / →
│   ├── utils/
│   │   └── quizUtils.js            # Thuật toán Fisher-Yates, chấm điểm thang 10 & thống kê lỗ hổng
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
└── vite.config.js
```

---

## 🚀 Hướng dẫn chạy Local & Deploy Vercel

### Yêu cầu môi trường
- Node.js phiên bản `18+` (khuyến nghị LTS hoặc mới hơn).

### Cài đặt và chạy ứng dụng

```bash
# 1. Cài đặt các thư viện phụ thuộc
npm install

# 2. Chạy server phát triển (mặc định tại http://localhost:5173)
npm run dev

# 3. Kiểm định toàn vẹn 289 câu hỏi & kho lý thuyết 4 tầng
node scripts/validate_quiz.js
node scripts/validate_theory.js

# 4. Đóng gói bản Production
npm run build

# 5. Xem trước bản build Production
npm run preview
```

### Deploy nhanh lên Vercel
1. Import repository GitHub vào [Vercel](https://vercel.com/new).
2. Vercel sẽ tự động nhận diện framework **Vite** với cấu hình mặc định:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Nhấn **Deploy** — ứng dụng chạy hoàn toàn phía client, không cần cấu hình biến môi trường.
