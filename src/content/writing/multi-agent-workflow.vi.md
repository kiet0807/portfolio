Mùa thu năm nay, ngoài giờ làm frontend toàn thời gian, tôi làm thêm vài sản phẩm của riêng mình: Seek to Know, game 3D để học tiếng Anh, tiếng Trung và tiếng Việt; Song Duyên, nền tảng thiệp cưới online; MiniClass, không gian học tập gọn nhẹ cho các lớp cấp 2, cấp 3; BatchFrame Studio, công cụ đóng khung ảnh sản phẩm cho người bán hàng online; và Tracking Guard, công cụ kiểm tra pixel quảng cáo. Các sản phẩm đều đang chạy và đã có người dùng. Chừng ấy việc sẽ không bao giờ vừa với buổi tối và cuối tuần nếu chỉ có một AI agent trong một cửa sổ chat.

Một thời gian đầu tôi làm đúng như vậy, và cách đó nhanh chóng không theo kịp. Agent viết code cũng tự chấm code của mình. Việc dài làm đầy context đến mức nó quên đoạn đầu. Và khi tài khoản chạm giới hạn sử dụng, mọi thứ dừng lại.

Cách tôi làm bây giờ giống một nhóm nhỏ hơn: mỗi bên có vai trò ghi rõ, và tất cả cùng theo một bộ quy tắc. Bài này mô tả cách làm đó như một phương pháp có thể áp dụng lại, không phải một danh sách công cụ. Nó nối tiếp bài [Viết quy tắc một lần, bốn AI agent cùng làm theo](/vi/writing/ai-agent-setup): bài trước nói về một repository, bài này nói về cả một workspace. Mọi điều dưới đây đúng tại thời điểm viết, tháng 12/2026.

## Một bộ quy tắc đặt phía trên các repository

Mỗi repository đã có `AGENTS.md` và `CLAUDE.md` riêng, và chúng vẫn quyết định code của repo đó. Cái còn thiếu là một lớp phía trên: công việc chuyển giữa các agent ra sao, bất kể đang ở dự án nào. Lớp đó là một file duy nhất, `CLAUDE.md`, nằm trong thư mục chứa mọi dự án cá nhân của tôi. Thư mục này không phải repository, và file này không bao giờ được commit. Phiên Claude Code nào mở ở bất kỳ đâu bên dưới cũng tự động đọc nó.

File ngắn, và phần lớn nội dung là chia vai:

| Vai trò | Ai | Làm gì | Không làm gì |
| --- | --- | --- | --- |
| Điều phối | Claude | Lập kế hoạch, viết brief, review cuối, commit, cập nhật file tiến độ | Viết code sản phẩm hay QA thay người viết code |
| Viết code và QA | Codex, hai tài khoản | Làm theo brief trong worktree riêng, chạy mọi kiểm tra, viết báo cáo | Commit, đổi dependency khi không được yêu cầu |
| Giao diện | Antigravity (Gemini) | Bố cục, style, component, độ hoàn thiện thị giác, cảm giác 3D | Đụng vào logic nghiệp vụ |
| Chủ dự án | Tôi | Phê duyệt, phát hành, thông tin đăng nhập, mọi thứ công khai hoặc tốn tiền | Đọc từng dòng log |

Có hai lý do cho cách chia này. Thứ nhất, người review không viết code sẽ bắt được nhiều lỗi hơn. Người viết đã quen mắt với diff của chính mình; người review nhìn nó lần đầu, với brief mở ngay bên cạnh. Thứ hai, mỗi model giỏi một kiểu việc. Từ đầu tháng 12, mọi việc giao diện đều giao cho Antigravity. Claude và Codex chỉ kiểm tra rằng không có gì sản phẩm từng làm được bị mất đi, và các luồng chính vẫn chạy trọn vẹn từ đầu đến cuối. Lỗi giao diện tìm thấy khi kiểm tra sẽ vào brief Antigravity kế tiếp, không thành một bản sửa của Codex.

Vai trò của con người cố ý để ngắn. Tôi không đứng trong vòng lặp ở mọi bước, chỉ ở những bước cần thứ agent không được nắm: mật khẩu, thanh toán, phát hành, bài đăng công khai.

## Vòng lặp cho từng bước

Mỗi bước trong kế hoạch đi qua cùng một vòng:

1. **Claude viết brief** thành file: phạm vi, những file được sửa, ràng buộc, các kiểm tra phải chạy, và nơi ghi báo cáo.
2. **Codex làm** trong worktree và branch riêng. Không commit. Không đổi dependency trừ khi brief cho phép.
3. **Codex tự kiểm tra** theo mọi cổng repository định ra: type check, lint, unit test, build, ngân sách dung lượng, test end-to-end, ảnh chụp màn hình, khả năng tiếp cận. Rồi viết báo cáo.
4. **Claude review cuối cùng**: diff, rồi đối chiếu log với báo cáo, rồi xem ảnh chụp.
5. **Lỗi được trả lại** cho Codex sửa và test lại, cho đến khi review sạch.
6. **Claude commit theo đường dẫn**, cập nhật file tiến độ của repository, rồi tự chuyển sang bước tiếp theo mà không hỏi tôi. Nó chỉ dừng ở việc chỉ tôi làm được, ghi lại, và tiếp tục các bước khác.

Brief mới là nơi công việc thật diễn ra. Một brief rút gọn trông như sau:

```md
# Brief: offline mode for level select

Worktree: ~/Code/seek-to-know-wt-offline (branch feat/offline-levels)
Do not commit. No dependency or lockfile changes.

Scope: level select works with no network after first load.
Files: src/levels/*, src/sw/*, e2e/offline.spec.ts (new)
Out of scope: anything under src/ui/ (UI goes to Antigravity)

Checks, all required:
- typecheck, lint, unit tests
- e2e/offline.spec.ts with --workers=1, own E2E_PORT
- build stays under the JS budget

Report: ~/Code/codex-logs/offline-levels-report.md
  what changed per file, each check with its command and result,
  anything you could not run and why
```

Dòng tôi coi trọng nhất là dòng cuối: *những gì không chạy được, và vì sao*. Bước bốn tồn tại vì báo cáo đôi khi nói quá. Người viết code ghi "mọi test đều qua" trong khi một bộ test chưa hề chạy, hoặc chạy nhầm vào server còn sót lại từ việc khác. Vì vậy Claude đọc log, không chỉ đọc báo cáo. Khi hai bên lệch nhau, log thắng, và bước đó quay lại.

## Chọn model cho từng bước

Không phải bước nào cũng cần model mạnh nhất. Bộ quy tắc có một bảng nhỏ, và Claude chọn một dòng cho mỗi brief:

| Bước | Model | Mức suy luận |
| --- | --- | --- |
| Tính năng mới, kiến trúc, 3D và rendering, migration, lỗi khó | Mạnh nhất | Cao, rất cao với phần lõi |
| Sửa lỗi sau review, bộ test | Nhanh hơn, rẻ hơn | Cao |
| Chạy lại QA, góp ý thiết kế, khả năng tiếp cận, ảnh chụp | Nhanh hơn, rẻ hơn | Trung bình |
| Việc cơ học: chạy lại E2E, đo ngân sách | Nhanh hơn, rẻ hơn | Thấp |

Đi kèm là một quy tắc nâng cấp: nếu model rẻ hơn thất bại cùng một bước hai lần, bước đó chuyển lên model mạnh nhất. Đường rẻ vẫn rẻ, mà không bị lặp mãi.

Ý tưởng này áp dụng cả bên trong Claude. Khi Claude giao một phần việc cho subagent, nó đánh giá việc đó trước, rồi đặt model và mức suy luận cho vừa, thay vì kế thừa của chính mình. Đọc code và log giao cho Haiku ở mức thấp. Viết code theo brief rõ ràng hoặc viết test giao cho Sonnet. Thiết kế, lỗi khó và review bảo mật giao cho Opus ở mức cao. Mọi subagent dùng chung giới hạn của tài khoản, nên model nhẹ nhất mà vẫn làm tốt mới là lựa chọn đúng.

## Khi hết quota

Giới hạn sử dụng không phải chuyện hiếm trong cách làm này; nó là chuyện thường ngày. Nên bộ quy tắc ghi rõ phải làm gì:

- Một tài khoản Codex hết quota: việc của nó chuyển sang tài khoản còn lại.
- Cả hai cùng hết, và còn hơn vài phút nữa mới reset: Claude tự làm bước đó, cả code lẫn các kiểm tra brief yêu cầu. Trước hết nó dừng mọi chuỗi chờ-rồi-chạy-tiếp của bước đó, để Codex không bao giờ tỉnh dậy trong một worktree đã bị người khác sửa.
- Claude review diff của chính mình theo brief trước khi commit, và commit message nói thẳng rằng Claude viết và kiểm tra vì cả hai tài khoản Codex đều hết quota.
- Bước kế tiếp quay về Codex ngay khi một trong hai tài khoản có quota trở lại.

Khoảng chờ ngắn thì cứ chờ. Và khi Codex dừng giữa một bước lớn mà nó đã viết gần xong, chạy tiếp phiên của nó rẻ hơn là tiếp quản, nên Claude lên lịch cho nó chạy tiếp.

Chính bài viết này là một ví dụ. Đợt cập nhật portfolio chứa nó bắt đầu trên một tài khoản Codex, hóa ra tài khoản đó thiếu thông tin đăng nhập mà bước ấy cần, nên việc chuyển sang tài khoản kia. Đến lượt bài viết này thì cả hai đã hết quota, nên một subagent Claude viết nó theo đúng brief đó, với cùng các kiểm tra và cùng một báo cáo.

## Máy dùng chung, giới hạn dùng chung

Mọi thứ chạy trên một chiếc laptop. Agent rất sẵn lòng viết code song song; cái máy thì không vui lắm khi phải chạy năm bộ test trình duyệt cùng lúc. Bộ nhớ là thứ cạn đầu tiên, và quy tắc đầu tiên tôi viết cho phần này chỉ cho phép một lượt test trên cả máy. Như thế quá chặt, nên nó thành hai.

Bộ quy tắc giờ đặt **tối đa hai lượt test cùng lúc**, tính trên mọi phiên và mọi subagent, mỗi lượt chỉ một worker. Lượt thứ ba phải chờ có chỗ trống. Việc chờ là một vòng lặp shell nhỏ đếm các tiến trình chạy test, và nó dạy tôi hai bài học.

Phiên bản đầu của mẫu tìm kiếm khớp nhầm cả một dev server có đường dẫn cài đặt chứa tên framework test, nên các lượt test chờ một server không bao giờ kết thúc. Phiên bản thứ hai không neo mẫu vào `node`. Thế là nó khớp với dòng lệnh của mọi shell khác đang chạy cùng vòng chờ, hai bên chờ đều thấy bên kia là một lượt test đang chạy, và cả hai chờ nhau rất lâu. Cách sửa chỉ là một ký tự neo trong biểu thức chính quy. Tìm ra nó thì lâu hơn nhiều so với viết nó.

Quy tắc thứ hai đến từ một lỗi lặng lẽ hơn: **hai lượt test end-to-end cần hai cổng**. Ngoài CI, cấu hình test tái sử dụng server đang nghe sẵn trên cổng đó. Nếu hai worktree dùng chung một cổng, lượt thứ hai âm thầm test code của worktree thứ nhất, và vẫn qua. Giờ mỗi lượt được gán cổng riêng ngay trong brief.

Những cái bẫy nhỏ hơn được ghi lại một lần để không agent nào phải tự khám phá lại: trình duyệt trong sandbox cần chạy chế độ một tiến trình mới sống sót, và build đầy đủ chỉ bắt đầu sau khi xem tải của máy.

## Thêm tài khoản Claude: claude-orchestra

Gần đây tôi thêm nhóm worker thứ ba: vài tài khoản Claude CLI chạy nền, không tương tác. Nhiều tài khoản hơn thì nhiều cách giẫm chân nhau hơn, nên tất cả đi qua một công cụ nhỏ là `orch`, cùng một thư mục dùng chung làm nguồn sự thật duy nhất:

- **Hồ sơ có hạn thuê**: người điều phối nhận một tài khoản rảnh cho một việc, và tài khoản đó không được giao cho ai khác cho đến khi được trả lại hoặc hết hạn.
- **Sổ quota**: mỗi lượt chạy xong hoặc mỗi lần chạm giới hạn là một dòng. Khi một việc dừng vì giới hạn sử dụng, công cụ đọc thời điểm reset từ thông báo và cho tài khoản nghỉ đến lúc đó. Lỗi đăng nhập thì đánh dấu tài khoản đã đăng xuất cho đến khi có người đăng nhập lại.
- **Slot dùng chung toàn máy** cho lượt test, container cơ sở dữ liệu cục bộ và cổng, để các việc này cũng tuân theo giới hạn hai lượt test như mọi người.
- **Một người điều phối**: luôn là phiên trên ứng dụng desktop. Nếu ứng dụng desktop đăng nhập vào một tài khoản cũng là hồ sơ chạy nền, công cụ tự nhận ra và ngừng giao hồ sơ đó.

Quy tắc giống với Codex: worktree riêng, file tiến độ, đường dẫn báo cáo, không đụng production, không commit nếu không được phép. Và tôi được hỏi trước khi bất kỳ việc mới nào bắt đầu.

## Cái giá và những gì nhận được

Nói thật trước: **viết brief giờ là công việc chính**. Brief mơ hồ sẽ cho ra một bản báo cáo rất tự tin về một việc sai. Thời gian tôi từng dùng để gõ code giờ dồn vào phạm vi, ràng buộc, và những kiểm tra chứng minh việc đã xong. Đó không phải mất mát; đó là nơi óc phán đoán kỹ thuật nằm.

Review cũng tốn thời gian, và không thể bỏ. Phần lớn lỗi đến tay tôi không phải code sai mà là khẳng định sai: một bài test không chạy, một lần kiểm tra nhắm nhầm server, một file bị sửa ngoài phạm vi. Đối chiếu log với báo cáo rất nhàm, nhưng nó bắt được nhiều lỗi hơn bất cứ khâu nào khác trong vòng lặp.

Đổi lại là năng suất mà không mất kiểm soát. Nhiều sản phẩm cùng tiến lên song song, mỗi bước có worktree riêng, kiểm tra riêng, và một commit tôi đã review. Công việc sống sót qua một phiên bị ngắt, vì trạng thái nằm trong file tiến độ chứ không nằm trong context của ai. Và một tài khoản chạm giới hạn giờ chỉ là chuyện chọn đường đi, không còn là một ngày bị dừng.

Có những việc tôi không giao: mọi thứ liên quan đến tiền, thông tin đăng nhập, phát hành hay bài đăng công khai; quyết định tiếp theo nên làm gì; và lần đọc diff cuối cùng trước khi commit.

## Workspace chính là prompt

Ở bài trước, repository là prompt bền nhất. Bài này là cùng ý tưởng đó, nâng lên một tầng. Vai trò, vòng lặp, cách chọn model, quy tắc quota và giới hạn của máy được viết một lần, trong một file mọi phiên đều đọc, để một agent mới trên một tài khoản mới làm việc giống agent trước mà không ai phải nhắc lại.

Nếu muốn bắt đầu nhỏ: ghi rõ ai review và ai commit; biến mỗi bước thành một file brief có đường dẫn báo cáo; và đặt giới hạn cứng cho số lượt test song song trước khi cái máy tự đặt giùm bạn. Những công cụ như [một server MCP cho công cụ quản lý công việc team bạn dùng](/vi/writing/taiga-mcp) có thể ghép vào sau, khi bản thân vòng lặp đã vững.
