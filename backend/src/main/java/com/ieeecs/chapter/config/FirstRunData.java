package com.ieeecs.chapter.config;

import com.ieeecs.chapter.model.Member;
import com.ieeecs.chapter.model.Member.Body;
import com.ieeecs.chapter.repository.MemberRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** Adds the 2026-27 team to an empty database. After that, change everything from the admin page, not here. */
@Component
@Profile("!cloud")
class FirstRunData implements CommandLineRunner {

    private static final String TERM = "2026-27";

    private final MemberRepository members;
    private int order;

    FirstRunData(MemberRepository members) {
        this.members = members;
    }

    @Override
    public void run(String... args) {
        if (members.count() > 0) {
            return;
        }
        senior("Sharavan", "Chair", "", "Leads the entire CS team");
        senior("Kavya", "Vice Chair", "", "Supports the Chair and coordinates leads");
        senior("Aditya", "Secretary", "", "Documentation and official communication");
        senior("Vyomakesh", "Treasurer", "", "Manages finances, expenses and sponsorships");
        senior("Revanth", "Joint Secretary", "", "Assists the Secretary and coordinates tasks");
        senior("Charitha", "Webmaster", "", "Manages the CS website and vTools documentation");
        senior("Vinuthna", "Membership Lead", "", "Membership and member engagement");
        senior("Sanjana", "Social Media Lead", "Social Media", "Social media management");
        senior("Sai Sathvik", "Social Media Lead", "Social Media", "Social media management");
        senior("Ruchith", "Content Lead", "Content", "Captions, articles and reports");
        senior("Sneha", "PR & Branding Lead", "PR", "Public relations and CS branding");
        senior("Pushkaran", "Photography & Videography Lead", "Photography", "Event photo and video coverage");
        senior("Sindhu", "Organising Lead", "Organising", "Event planning and logistics");
        senior("Supriya", "Organising Lead", "Organising", "Event planning and logistics");
        senior("Sathvika", "Hospitality Lead", "Hospitality", "Guest and speaker coordination");
        senior("Hasini", "Technical Lead", "Technical", "Technical setup and support");
        senior("Somasharan", "Outreach Lead", "Outreach", "External outreach and collaborations");
        senior("To be announced", "Design Lead", "Design", "");

        juniors("Content", "Sankuri Sowmya", "E Raja Vaishnavi", "Kavya Veginati");
        juniors("Outreach", "Rekha Auduru", "Boyanapalli Chaithra Narayani", "Mithilesh");
        juniors("Design", "Kambhampati Akhil", "Neelesh Puvvada", "Jyotsna Mekala");
        juniors("PR", "Samyuktha Lanka", "Lakshya Kalluri", "Voggu Khoushal");
        juniors("Social Media", "K. A. Sreeshanth Krishna", "Koyeti Manushri Sagar", "K Chanakya Reddy");
        juniors("Photography", "B. Karthikeya", "Vrishin Reddy");
        juniors("Hospitality", "Thanaya", "Pera Amogha Varsha", "M. Shashank");
        juniors("Organising", "I. Abhiram Reddy", "Gollen Shaurya", "Bonagiri Sravya");
        juniors("Technical", "Yada Sneha", "Dwarakesh Katrapally", "Enugala Dyuthi");
    }

    private void senior(String name, String position, String committee, String responsibility) {
        save(name, Body.SENIOR, position, committee, responsibility);
    }

    private void juniors(String committee, String... names) {
        for (String name : names) {
            save(name, Body.JUNIOR, committee + " Committee", committee, "");
        }
    }

    private void save(String name, Body body, String position, String committee, String responsibility) {
        Member m = new Member();
        m.setName(name);
        m.setBody(body);
        m.setPosition(position);
        m.setCommittee(committee);
        m.setResponsibility(responsibility);
        m.setTermYear(TERM);
        m.setSortOrder(order += 10);
        members.save(m);
    }
}
