package com.caskagent.asset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "organization")
public class Organization {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    @Column(name = "registration_no")
    private String registrationNo;

    protected Organization() {}

    public Organization(String name, String registrationNo) {
        this.name = name;
        this.registrationNo = registrationNo;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getRegistrationNo() { return registrationNo; }
}
