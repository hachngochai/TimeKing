# TimeKing

[**Mở TimeKing trên GitHub Pages**](https://hachngochai.github.io/TimeKing/)

Công cụ soạn thời khóa biểu cho sinh viên Đại học Bách khoa Hà Nội. TimeKing chạy trong trình duyệt, không đăng nhập SIS và không đăng ký lớp thay sinh viên.

## Xếp lịch từ tệp và ảnh

1. Chọn **Tải lịch** rồi mở tệp XLSX hoặc CSV của học kỳ. Có thể kéo cả bảng và ảnh vào trang cùng lúc. Tệp mới được mở thay cho dữ liệu minh họa.
2. Chọn **Ảnh mã HP** hoặc dán ảnh bằng Ctrl + V. Ảnh cắt sát cột mã, chữ nằm ngang và đủ rõ cho kết quả tốt hơn. Hỗ trợ tối đa 6 ảnh PNG, JPG hoặc WebP mỗi lần.
3. Kiểm tra từng mã so với ảnh. Mã nghi ngờ có thể được sửa trực tiếp hoặc chấp nhận theo gợi ý. Chỉ mã có nhóm lớp hợp lệ mới được xếp. Nếu thiếu mã, gõ bổ sung hoặc chọn **Quét kỹ hơn**.
4. Nhấn **Xếp lịch**. Dùng nút tùy chọn cạnh **Xếp lịch tự động** để đặt ngày nghỉ, khung giờ, ưu tiên ít ngày học hoặc ít khoảng trống. Chọn học phần hoặc ô lịch để xem chi tiết, ghim hoặc bỏ ghim lớp.
5. Bật **Đổi lớp** bên trái **Xuất lịch**. Kéo môn vào ô xanh, hoặc chạm vào môn rồi chạm giờ mới. Ô đỏ báo giờ xung đột hoặc ngoài giới hạn đã chọn. Nếu nhiều nhóm lớp cùng giờ, hãy chọn nhóm theo các buổi kèm, tuần và phòng. Web chỉ cho đổi sang nhóm lớp có trong dữ liệu. Các buổi trong nhóm đổi cùng nhau cho cả kỳ, các môn khác giữ nguyên.
6. Dùng **Ctrl + Z** để hoàn tác, **Ctrl + Y** để làm lại hoặc dùng hai nút trên bảng. Chọn **Xong** để giữ lớp đã đổi và quay về chế độ xem ban đầu. Môn đã đổi sẽ được ghim. Có thể bỏ ghim bằng cách nhấn vào học phần.
7. Chuyển phương án và xem từng tuần. Dùng **Lưu lịch** để giữ lại trên trình duyệt này. Trong **Xuất lịch** có thể tải CSV, in thành PDF hoặc sao chép mã lớp.

Để thử nhanh, chọn **Hướng dẫn → Tải tệp mẫu**, mở lại CSV vừa tải và nhập các mã MI1111, IT1110, PH1111, CH1010, FL1101, SSH1111. Mã lớp, phòng và lịch đi kèm chỉ là ví dụ.

## Xếp lớp trực tiếp

Nhập tên môn, giảng viên, mã học phần hoặc mã lớp vào ô tìm kiếm bên cạnh lịch. Nút cộng thêm môn vào danh sách. Mở môn để xem từng nhóm, rê chuột hoặc nhấn biểu tượng mắt để xem trước. Kéo thẻ nhóm vào lịch hoặc chọn **Ghim lớp**. Giờ học luôn lấy từ tệp, bao gồm cả buổi kèm và các tuần học luân phiên.

- **Tự động** tìm các tổ hợp đủ môn ngay khi chọn học phần.
- **Thủ công** chỉ hiện nhóm đã ghim. Bạn có thể lưu lịch đang xếp dở. Bỏ ghim để đưa một môn về danh sách chờ.
- **Kết hợp** giữ các lớp bạn đã ghim rồi xếp nốt những môn còn lại khi nhấn nút xếp. Nếu một lựa chọn đòi hỏi đổi lớp khác, dùng **Thử đổi** để xem thay đổi trước khi xác nhận.

Trên điện thoại, nhấn **Học phần** để mở danh sách. Trong **Đổi lớp**, chạm vào môn rồi chọn giờ thay thế ở đầu bảng. Trên máy tính, nút cạnh số phương án dùng để ẩn hoặc hiện thanh bên.

## Nhập bảng lớp từ ĐKTC

1. Mở [ĐKTC HUST](https://e.hust.edu.vn/dktc/) và chọn **Bước 1 · Chọn lớp**. Sao chép các bảng lớp đang hiển thị, gồm cột số thứ tự đến sĩ số. Chỉ sao chép bảng lớp.
2. Trên TimeKing, chọn **Soạn lịch → Dán ĐKTC**, dán bảng và kiểm tra số học phần, lớp và buổi trước khi chọn **Duyệt và nhập**. Tùy chọn giữ bản nhập lưu các trường của bảng lớp trong thẻ trình duyệt hiện tại. Tắt tùy chọn khi dùng máy chung.
3. Bấm **Bảng ĐKTC** để tìm theo mã, tên học phần hoặc ghi chú. Lớp đã đăng ký thành công được ghim nếu xác định được nhóm lớp. Lớp đóng hoặc hết chỗ chỉ dùng để tra cứu, trừ lớp bạn đã đăng ký thành công. Lớp chưa có giờ vẫn được liệt kê và không chiếm ô trên lịch.

Trạng thái và sĩ số phản ánh thời điểm sao chép. Muốn cập nhật toàn bộ nguồn lớp, hãy dán bảng mới. Dữ liệu cá nhân không được đưa vào mã nguồn trang web.

## Lịch đã đăng ký

Mở **Đăng ký nhanh → Lịch đã đăng ký** để xem các lớp thành công trong bảng ĐKTC theo tuần. Lớp chưa có giờ hiện ở mục riêng. Mỗi học phần chỉ tính tín chỉ một lần dù có nhiều lớp kèm. Dấu tự đánh trong Đăng ký nhanh không thay đổi kết quả từ trường.

1. Chọn **Cập nhật từ ĐKTC** và dán bảng ở Bước 1 trên [ĐKTC HUST](https://e.hust.edu.vn/dktc/). Điền kỳ học nếu cần. Không dán thông tin tài khoản, OTP hay mã QR.
2. Xem các lớp mới, đổi giờ hoặc vắng mặt trong lần nhập này. Mặc định giữ lớp cũ để tránh mất dữ liệu khi chỉ sao chép một phần. Chỉ chọn bỏ lớp vắng mặt sau khi đã kiểm tra đủ bảng và đúng học kỳ. Khi đổi kỳ, cần xác nhận thay lịch.
3. Nhấn **Cập nhật lịch riêng**. Bản đang soạn giữ nguyên. Có thể đánh dấu các nhóm trùng đủ mã lớp trong Đăng ký nhanh, hoặc chọn **Soạn từ lịch này** để thay nguồn đang soạn bằng các lớp thành công. Hãy lưu phương án cần giữ trước khi thay nguồn.

### Đối chiếu ảnh đăng ký

1. Từ **Đăng ký nhanh** hoặc **Lịch đã đăng ký**, chọn **Đối chiếu ảnh**. Chụp riêng các lớp thành công trong cùng học kỳ, giữ mã lớp và mã học phần trên cùng hàng. Cắt bỏ thông tin tài khoản. Chọn, kéo thả hoặc dán tối đa 3 ảnh PNG, JPG, WebP, mỗi ảnh tối đa 16 MB.
2. So ảnh với các dòng **Đã có**, **Chưa có** hoặc **Khác lớp**. Nhấn ảnh để phóng to. Sửa mã, thêm dòng thiếu, bỏ dòng sai hoặc bổ sung tên và tín chỉ nếu chưa có dữ liệu. **Quét kỹ hơn** tải bộ nhận diện qua mạng khi cần. Cả hai chế độ đều xử lý ảnh trên máy.
3. Tích từng lớp thành công và chọn **Xác nhận và lưu**. Sửa một dòng sẽ bỏ tích dòng đó. Đỏ là **Chưa thao tác**, vàng là **Đang thực hiện**, xanh là **Đã duyệt**. Duyệt trong TimeKing không gửi đăng ký hay xác minh kết quả với trường.

Ảnh chỉ giúp đọc cặp mã. Kiểm tra bằng mắt vì chữ nhỏ, hàng bị cắt, mã lớp kèm hoặc cột lẫn nhau có thể làm sai kết quả. Lớp trùng và lớp vắng trong ảnh giữ nguyên. Nếu cùng môn khác lớp, cả hai lớp được giữ khi bạn chọn thêm. Muốn thay lớp hoặc đổi kỳ, dùng bảng ĐKTC đầy đủ. Giờ, phòng và tuần lấy từ lớp khớp trong nguồn đang mở, trừ dữ liệu mẫu. Nếu không tìm thấy lịch, lớp được ghi vào mục chưa có giờ.

Lịch khách lưu trong thẻ đang dùng. Với tài khoản cá nhân, các lớp đã duyệt đồng bộ cùng bảng riêng. Ảnh, tên tệp ảnh và văn bản nhận diện thô không được lưu trong bảng. Chỉ nhóm khớp đủ mã lớp mới được đánh dấu đã duyệt trong Đăng ký nhanh. Bản đang soạn được giữ nguyên. Muốn xếp lại từ kết quả, chọn **Soạn từ lịch này**.

### Chuyển từ thẻ ĐKTC bằng tiện ích Chrome hoặc Edge

Tiện ích trong thư mục `extension/` là tùy chọn cho máy tính. Tại trang quản lý tiện ích, bật chế độ dành cho nhà phát triển và chọn **Tải tiện ích đã giải nén** rồi chọn thư mục `extension/`. Tải lại [TimeKing](https://hachngochai.github.io/TimeKing/). Mở đúng một thẻ TimeKing trong cùng cửa sổ với ĐKTC.

Tại ĐKTC, mở Bước 1, bỏ bộ lọc, mở các bảng cần lấy và bấm biểu tượng tiện ích. Chọn **Xem trước trên TimeKing** rồi đối chiếu trước khi lưu. Mỗi lần cần làm mới, lặp lại thao tác này. Tiện ích chỉ đọc các hàng thành công đã hiển thị trên trang ĐKTC khi người dùng bấm. Nó không tự đăng nhập, đăng ký lớp, đọc cookie, lưu mã xác thực hoặc chạy đồng bộ nền với HUST. Các hàng chưa tải hoặc chưa hiển thị có thể bị thiếu.

## Đăng ký nhanh (Fast Register)

1. Mở thời khóa biểu từ tệp của học kỳ hoặc mở lịch đã lưu. Chọn **Đăng ký nhanh**. Bảng lấy các môn đã xếp của cả kỳ, kể cả khi bạn đang xem một tuần. Các môn chưa xếp được liệt kê riêng.
2. Chọn **Đặt giờ mở** nếu cần đếm ngược theo giờ Việt Nam. Đánh dấu sao cho các môn ưu tiên. Nhấn **Mở QLĐT** để mở [cổng sinh viên HUST](https://qldt.hust.edu.vn/students) ở cửa sổ hoặc thẻ riêng tùy trình duyệt.
3. Nhấn một mã lớp để sao chép. Tìm và chọn lớp trên QLĐT, sau đó nhấn **Chưa thao tác** ở môn tương ứng trong TimeKing. Có thể gom nhiều môn vào một lượt. Đối chiếu các lớp kèm theo [hướng dẫn đăng ký của HUST](https://storage.googleapis.com/hust-files/info-portal/2026-12-16_08-24-22/HD%20DK%20lop%20hoc%20ky%2020262-V2.20261216.pdf).
4. Nếu đã chọn cả nhóm bên QLĐT, dùng nút **Đánh dấu … môn** để gom nhanh. Các môn đã đăng ký hoặc đã báo hết chỗ sẽ được bỏ qua.
5. **Mỗi lần xác nhận đăng ký, nhập OTP 6 số từ Authenticator trực tiếp trên QLĐT.** TimeKing không nhận OTP, truy cập tài khoản hay gửi đăng ký. Dùng **Đối chiếu kết quả** và chỉ tích các môn đã thành công trên QLĐT. Những môn còn lại giữ trạng thái đã chọn để bạn xử lý tiếp.
6. Nếu lớp đầy, nhấn **Hết chỗ?**, chọn đúng mã hết chỗ rồi chọn **Đổi & ghim** hoặc **Ghi hết chỗ**. TimeKing lọc các nhóm khác theo lịch cả kỳ, chương trình, giờ học và mã bạn báo đầy. Hãy kiểm tra sĩ số thực tế và chọn lại lớp trên QLĐT. Thay đổi lịch trong TimeKing không thay đổi đăng ký trên cổng trường.

Tiến độ lưu theo nguồn dữ liệu và nhóm mã lớp trong thẻ trình duyệt hiện tại khi dùng khách hoặc trên bảng riêng khi đăng nhập. Tải lại tệp từ máy tạo một nguồn mới. Đặt lại tiến độ không xóa lịch đã lưu hay thay đổi đăng ký trên cổng trường.

## Đi bộ giữa các tòa

Chọn **Bản đồ** trên lịch để xem lộ trình từng chặng, phóng to và hiệu chỉnh số phút từ D3 đến D9. Mốc mặc định 5 phút là giả định. Chọn **Ít đi bộ** để xếp lại cả kỳ theo các điều kiện đang có. Các lớp đã ghim vẫn giữ nguyên. Nếu đủ dữ liệu, danh sách phương án hiển thị tổng số phút ước tính để so sánh.

Sơ đồ được dựng từ bản đồ Bách khoa do người dùng cung cấp. Các đoạn đường và vị trí tiếp cận tòa nhà là xấp xỉ. TimeKing tìm đường ngắn trên mạng lối đi minh họa và quy đổi theo mốc đã chọn. Không dùng GPS. Thời gian qua đường, lên tầng và đi trong cùng một tòa chưa được tính.

Chỉ tính chuyển lớp giữa các buổi liên tiếp trong cùng ngày và cùng tuần, kể cả qua giờ trưa. Không tính đi từ nhà tới trường. Buổi thiếu tuần được tính trong các tuần học đã biết. Nếu thiếu toàn bộ tuần, ứng dụng tính một tuần mẫu. Các chặng thiếu thông tin phòng được liệt kê riêng. Khi xếp, ưu tiên ít chặng chưa rõ, sau đó tổng thời gian đi bộ thấp, sau cùng là ít lượt có nguy cơ đến trễ. Đây là ước tính trong các phương án đã duyệt.

## Định dạng đầu vào

Mỗi dòng mô tả một buổi học. Các buổi có cùng mã học phần và mã lớp được gom lại. Một tệp nên chứa một học kỳ.

| Cột | Ví dụ | Cách dùng |
| --- | --- | --- |
| Mã HP, Mã học phần | MI1111 | Đối chiếu với ảnh |
| Mã lớp | 156201 | Xác định lớp đăng ký |
| Thứ | 2, T2, Thứ hai | Từ thứ hai đến chủ nhật |
| Thời gian | 0645-0910 hoặc 06:45-09:10 | Ưu tiên giờ trong tệp. Có thể tách cột giờ bắt đầu và kết thúc |
| Tiết bđ, Tiết kt, Buổi | 1, 3, Sáng | Dự phòng khi không có giờ, dùng [khung tiết của HUST](https://ctt.hust.edu.vn/DisplayWeb/DisplayBaiViet?baiviet=33321) |
| Tuần học | 1-8,10-17 | Không ghi tuần thì kiểm tra trùng như học mọi tuần |
| Mã lớp kèm, Loại lớp | 156201, BT | Liên kết với lớp khác trong cùng học phần |
| Chương trình, CTĐT, Hệ đào tạo | CT Chuẩn, Elitech, SIE | Lọc nhóm lớp ở cả ba chế độ. Khi chọn một chương trình, nhóm thiếu toàn bộ thông tin chương trình sẽ bị ẩn. Chọn Tất cả để xem lại. |
| Tên học phần, Phòng, TC, Giảng viên, Nhóm | Giải tích I, D3-201, 4 | Bổ sung thông tin hiển thị |

Có thể tham khảo [cấu trúc bảng thời khóa biểu do HUST công bố](https://hust.edu.vn/uploads/sys/quality-assurance/2019/05/cea-07-01-14-the-teaching-assignment-of-the-see-in-the-last-2-years.409922.21711.pdf). Với tệp XLS cũ, hãy lưu lại dưới dạng XLSX hoặc CSV UTF-8. Kiểm tra **Chi tiết tệp** nếu thiếu môn.

## Giới hạn và dữ liệu

- Mỗi phương án chọn một nhóm lớp cho mỗi môn. Các buổi xung đột khi trùng thứ, giao nhau về giờ và có tuần học chung. Lớp học khác tuần vẫn có thể cùng giờ.
- TimeKing ghép lớp theo mã lớp kèm có trong bảng. Nếu bảng không ghi liên kết, phần mềm không tự suy ra các cặp LT, BT hay TN bắt buộc. Luôn kiểm tra quy định về nhóm, học phần song hành, lớp còn chỗ, học phí và điều kiện đăng ký trên cổng trường.
- Tìm kiếm theo chiều sâu, duyệt môn ít lựa chọn trước. Giới hạn 45 môn, 80.000 lượt xét và tối đa 60 phương án hiển thị. Khi chạm giới hạn, có thể còn phương án tốt hơn. Có thể ghim thêm lớp để thu hẹp tìm kiếm.
- Tệp gốc và ảnh được xử lý trên thiết bị. Chế độ quét nhanh dùng mẫu ký tự trên máy. Khi không tìm thấy mã khớp hoặc khi chọn quét kỹ, trình duyệt tải [Tesseract.js](https://github.com/naptha/tesseract.js) cùng dữ liệu tiếng Anh từ jsDelivr và nhận diện tại chỗ. Mã đọc được có thể sai hoặc thiếu.
- Chế độ khách dùng localStorage cho thư viện và sessionStorage cho lịch ĐKTC, kết quả đã cập nhật và tiến độ trong thẻ. Xóa dữ liệu trang sẽ mất lịch khách. Không đưa tệp hay ảnh cá nhân lên kho mã nguồn.
- Khi đăng nhập, bảng riêng lưu tên hiển thị, tên bảng, tiến độ, lịch đã đăng ký, lịch đã lưu, tùy chọn và bản đang soạn. Với nguồn ĐKTC, bản đang soạn gồm các dòng lớp đã nhập. Với Excel hoặc CSV, chỉ các học phần đang chọn được giữ khi chuyển thiết bị. Tệp và ảnh gốc không được đưa vào bảng. Tùy chọn sao chép từ khách chỉ có hiệu lực khi tạo bảng mới. Bản khách và thư viện khách vẫn ở máy, cần lưu ý khi dùng máy chung.
- Thay đổi tự lưu sau khi chỉnh sửa. TimeKing kiểm tra phiên bản khi trở lại thẻ hoặc mỗi phút khi thẻ đang mở. Khi hai thiết bị cùng sửa, tải bản sao JSON nếu muốn giữ nội dung cục bộ rồi mở bản mới. Tệp JSON là bản sao để đối chiếu, chưa hỗ trợ nhập ngược. Không chia sẻ tệp này công khai.

## Cấu hình bảng riêng

Phần khách chạy độc lập. Đăng nhập trên GitHub Pages dùng Firebase Authentication với Google. Worker xác minh ID token qua Google, kiểm tra đúng dự án và dùng UID đã xác thực làm khóa bản ghi D1. Dữ liệu riêng không được gửi tới GitHub. Người quản trị cơ sở dữ liệu có quyền truy cập dữ liệu trong D1.

1. Dùng một dự án Firebase dành cho TimeKing, tạo ứng dụng Web, bật Google trong Authentication và thêm `hachngochai.github.io` vào Authorized domains. Chỉ dùng bốn trường công khai của Web SDK gồm `projectId`, `appId`, `apiKey` và `authDomain` dạng `<projectId>.firebaseapp.com`. Không sử dụng khóa tài khoản dịch vụ.
2. Dùng `schema.sql` để tạo bảng trên D1 `timeking-boards` nếu chưa có. Gắn cơ sở dữ liệu này với Worker `timeking-api` bằng tên `DB`. Mã Worker nằm trong `worker.mjs`. Tệp `wrangler.toml` đã khai báo binding cho dự án này.
3. Trong Settings của Worker, thêm biến `FIREBASE_CONFIG` dạng JSON có đúng bốn trường trên. Triển khai Worker và kiểm tra `/v1/health` trả về `{"storage":true,"configured":true}`. Khi thiếu cấu hình, API bảng từ chối yêu cầu và giao diện vẫn dùng được ở chế độ khách.
4. Mở hai tài khoản Google độc lập trên hai trình duyệt để kiểm tra quyền truy cập, sau đó mở cùng một tài khoản trên hai thiết bị để kiểm tra đồng bộ. Khi đổi miền, cập nhật cả URL trong `src/cloud.js`, nguồn cho phép trong `worker.mjs`, cấu hình Firebase và đích của tiện ích trước khi tạo lại trang.

## Phát triển

Trang chủ là một tệp HTML độc lập. Mở trực tiếp `index.html` trên Chrome hoặc Edge mới để dùng chế độ khách. Mã nguồn tách theo chức năng trong `src/`. Dùng Node.js 24 trở lên để chạy đầy đủ bộ kiểm thử với SQLite.

```sh
node build.mjs
node build.mjs --check
node test/planner.mjs
node test/sync.mjs
node test/account.mjs
```

Kiểm thử trình duyệt dùng Chrome và Playwright Core. Bài thử đối chiếu ảnh tạo PNG từ dữ liệu giả trong bộ nhớ, không dùng ảnh chụp thật.

```sh
npm install --ignore-scripts --no-save --no-package-lock playwright-core@1.56.1
node test/browser.mjs
```

GitHub Pages phục vụ thư mục gốc của nhánh `main`. Khi cập nhật, đưa cả mã nguồn lẫn trang đã tạo lên cùng một commit. GitHub Actions kiểm tra đồng bộ giữa hai bản và chạy thử trên Chrome với dữ liệu minh họa.
